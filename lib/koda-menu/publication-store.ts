import { createHash, randomUUID } from "node:crypto"
import { linkSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs"
import { dirname, isAbsolute, join } from "node:path"
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3"
import { createPresignedPost } from "@aws-sdk/s3-presigned-post"
import { isPublicSlug, isReservedPublicSlug } from "./urls"
import { MAX_PAGE_IMAGE_SIZE, MAX_PDF_SIZE } from "./model"
import { managedFilePattern, managedSlugPattern, type ManagedPublication } from "./managed-publication"

type Store = { bucket: string; cdn: string } | { directory: string }

export function publicationStore(): Store | undefined {
  const bucket = process.env.KODA_MENU_S3_BUCKET
  if (bucket) {
    const origin = new URL(process.env.KODA_MENU_CDN_ORIGIN ?? "")
    if (origin.protocol !== "https:" || origin.href !== origin.origin + "/") {
      throw new Error("KODA_MENU_CDN_ORIGIN debe ser un origen HTTPS.")
    }
    return { bucket, cdn: origin.origin }
  }
  const directory = process.env.KODA_MENU_LOCAL_STORE
  if (process.env.NODE_ENV === "development" && directory && isAbsolute(directory)) return { directory }
}

let client: S3Client | undefined
function s3() {
  return client ??= new S3Client({})
}

export function publicationSlug(businessId: string) {
  return "m-" + createHash("sha256").update(businessId).digest("hex").slice(0, 32)
}

function missing(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT"
}

function localRead(directory: string, key: string) {
  try {
    return readFileSync(join(directory, key))
  } catch (error) {
    if (!missing(error)) throw error
  }
}

function localWrite(directory: string, key: string, bytes: Uint8Array | string) {
  const path = join(directory, key)
  const temporary = path + "." + randomUUID()
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(temporary, bytes, { flag: "wx" })
  renameSync(temporary, path)
}

export async function readPublication(store: Store, slug: string) {
  if (!managedSlugPattern.test(slug)) return
  const key = `publications/${slug}.json`
  if ("directory" in store) {
    const body = localRead(store.directory, key)
    if (!body) return
    const record = JSON.parse(body.toString("utf8")) as ManagedPublication
    return { record, tag: record.version }
  }
  try {
    const { Body, ETag } = await s3().send(new GetObjectCommand({ Bucket: store.bucket, Key: key }))
    if (!Body || !ETag) throw new Error("El registro de publicación está incompleto.")
    return { record: JSON.parse(await Body.transformToString()) as ManagedPublication, tag: ETag }
  } catch (error) {
    if (!(error instanceof Error && error.name === "NoSuchKey")) throw error
  }
}

export class PublicSlugConflict extends Error {
  constructor() {
    super("Esta liga ya está ocupada. Cambia el nombre para continuar.")
  }
}

export async function readPublicSlug(store: Store, value: string) {
  if (!isPublicSlug(value) || isReservedPublicSlug(value)) return
  const key = `publications/aliases/${value}.txt`
  let target: string | undefined
  if ("directory" in store) {
    target = localRead(store.directory, key)?.toString("utf8")
  } else {
    try {
      const { Body } = await s3().send(new GetObjectCommand({ Bucket: store.bucket, Key: key }))
      target = await Body?.transformToString()
    } catch (error) {
      if (!(error instanceof Error && error.name === "NoSuchKey")) throw error
    }
  }
  return target && managedSlugPattern.test(target) ? target : undefined
}

export async function reservePublicSlug(store: Store, value: string, target: string) {
  if (!isPublicSlug(value) || isReservedPublicSlug(value)) throw new PublicSlugConflict()
  const key = `publications/aliases/${value}.txt`
  if ("directory" in store) {
    const path = join(store.directory, key)
    const temporary = path + "." + randomUUID()
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(temporary, target, { flag: "wx" })
    try {
      linkSync(temporary, path)
      return
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "EEXIST")) throw error
    } finally {
      unlinkSync(temporary)
    }
  } else {
    try {
      await s3().send(new PutObjectCommand({
        Bucket: store.bucket, Key: key, Body: target, ContentType: "text/plain", CacheControl: "no-store", IfNoneMatch: "*",
      }))
      return
    } catch (error) {
      if (!(error instanceof Error && ["PreconditionFailed", "ConditionalRequestConflict"].includes(error.name))) throw error
    }
  }
  if (await readPublicSlug(store, value) !== target) throw new PublicSlugConflict()
}

export class PublicationConflict extends Error {
  constructor() {
    super("La publicación cambió en otra sesión. Recarga el panel antes de guardar.")
  }
}

export async function writePublication(store: Store, record: ManagedPublication, tag?: string) {
  const key = `publications/${record.slug}.json`
  const body = JSON.stringify(record)
  if ("directory" in store) {
    const current = localRead(store.directory, key)
    const actual = current && (JSON.parse(current.toString("utf8")) as ManagedPublication).version
    if (actual !== tag) throw new PublicationConflict()
    localWrite(store.directory, key, body)
    return
  }
  try {
    await s3().send(new PutObjectCommand({
      Bucket: store.bucket, Key: key, Body: body, ContentType: "application/json", CacheControl: "no-store",
      ...(tag ? { IfMatch: tag } : { IfNoneMatch: "*" }),
    }))
  } catch (error) {
    if (error instanceof Error && ["PreconditionFailed", "ConditionalRequestConflict"].includes(error.name)) {
      throw new PublicationConflict()
    }
    throw error
  }
}

const contentTypes: Record<string, string> = {
  pdf: "application/pdf", jpg: "image/jpeg", png: "image/png", webp: "image/webp",
}

export async function saveAsset(store: Store, slug: string, bytes: Buffer, extension: string) {
  const file = createHash("sha256").update(bytes).digest("hex") + "." + extension
  const key = `media/${slug}/${file}`
  if ("directory" in store) {
    localWrite(store.directory, key, bytes)
  } else {
    try {
      await s3().send(new PutObjectCommand({
        Bucket: store.bucket, Key: key, Body: bytes, ContentType: contentTypes[extension],
        CacheControl: "public, max-age=31536000, immutable", IfNoneMatch: "*",
      }))
    } catch (error) {
      if (!(error instanceof Error && error.name === "PreconditionFailed")) throw error
    }
  }
  return `/api/koda-menu/assets/${slug}/${file}`
}

export function readAsset(store: Store, slug: string, file: string) {
  if (!managedSlugPattern.test(slug) || !managedFilePattern.test(file)) return
  const key = `media/${slug}/${file}`
  if ("cdn" in store) return { url: new URL(key, store.cdn), type: contentTypes[file.split(".")[1]] }
  const bytes = localRead(store.directory, key)
  if (bytes) return { bytes, type: contentTypes[file.split(".")[1]] }
}

const uploadKinds = {
  pdf: { extension: "pdf", types: ["application/pdf"], maxBytes: MAX_PDF_SIZE },
  page: { extension: "page", types: ["image/webp", "image/jpeg"], maxBytes: MAX_PAGE_IMAGE_SIZE },
} as const

function uploadKey(kind: keyof typeof uploadKinds, slug: string, uploadId: string) {
  return `uploads/${slug}/${uploadId}.${uploadKinds[kind].extension}`
}

export async function createUpload(store: Store, slug: string, kind: keyof typeof uploadKinds, type: string) {
  if ("directory" in store) return null
  const { types, maxBytes } = uploadKinds[kind]
  if (!types.some(allowed => allowed === type)) throw new Error("Tipo de archivo no admitido.")
  const uploadId = randomUUID()
  const upload = await createPresignedPost(s3(), {
    Bucket: store.bucket,
    Key: uploadKey(kind, slug, uploadId),
    Expires: 300,
    Fields: { "Content-Type": type },
    Conditions: [
      ["eq", "$Content-Type", type],
      ["content-length-range", 1, maxBytes],
    ],
  })
  return { ...upload, uploadId }
}

export async function readUpload(store: Store, slug: string, kind: keyof typeof uploadKinds, uploadId: string) {
  if ("directory" in store) return
  try {
    const { Body } = await s3().send(new GetObjectCommand({
      Bucket: store.bucket, Key: uploadKey(kind, slug, uploadId),
    }))
    if (Body) return Buffer.from(await Body.transformToByteArray())
  } catch (error) {
    if (!(error instanceof Error && error.name === "NoSuchKey")) throw error
  }
}
