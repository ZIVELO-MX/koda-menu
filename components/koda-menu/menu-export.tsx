import { Document, Page, StyleSheet, Text, View, pdf } from "@react-pdf/renderer"
import { mxn, menuSlug, type MenuDraft } from "@/lib/koda-menu/model"
import { saveFile } from "@/lib/koda-menu/files"

const styles = StyleSheet.create({
  page: { padding: 42, fontSize: 11, color: "#1c1b17", backgroundColor: "#fafaf7" },
  title: { fontSize: 30, fontFamily: "Helvetica-Bold", marginBottom: 6 },
  intro: { color: "#5e5a51", marginBottom: 14 },
  category: { fontSize: 16, fontFamily: "Helvetica-Bold", marginBottom: 8, marginTop: 12 },
  item: { borderBottom: "1 solid #ebe9e0", paddingVertical: 8 },
  line: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  name: { fontFamily: "Helvetica-Bold", flex: 1 },
  description: { color: "#5e5a51", marginTop: 4 },
  footer: { position: "absolute", right: 42, bottom: 24, color: "#5e5a51" },
})

export async function exportDigitalMenu(menu: MenuDraft) {
  const groups = new Map<string, MenuDraft["products"]>()
  for (const product of menu.products) {
    const key = product.category.trim() || "Sin categoría"
    const group = groups.get(key) ?? []
    group.push(product)
    groups.set(key, group)
  }
  const document = (
    <Document title={menu.name} language="es-MX">
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>{menu.name || "Menú"}</Text>
        {menu.intro ? <Text style={styles.intro}>{menu.intro}</Text> : null}
        {[...groups].map(([category, products]) => (
          <View key={category}>
            <Text style={[styles.category, { color: menu.accent }]} minPresenceAhead={35}>{category}</Text>
            {products.map(product => (
              <View key={product.id} style={styles.item} wrap={false}>
                <View style={styles.line}>
                  <Text style={styles.name}>{product.name || "Platillo sin nombre"}</Text>
                  <Text>{mxn.format(product.price)}</Text>
                </View>
                {product.description ? <Text style={styles.description}>{product.description}</Text> : null}
              </View>
            ))}
          </View>
        ))}
        <Text style={styles.footer} fixed render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
      </Page>
    </Document>
  )
  saveFile(await pdf(document).toBlob(), `${menuSlug(menu.name)}.pdf`)
}
