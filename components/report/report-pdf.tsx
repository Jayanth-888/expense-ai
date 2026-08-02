import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { categoryLabel } from "@/lib/categories";

const styles = StyleSheet.create({
  page: { padding: 32, fontSize: 11, fontFamily: "Helvetica" },
  title: { fontSize: 18, marginBottom: 4, fontWeight: "bold" },
  subtitle: { fontSize: 11, color: "#666", marginBottom: 16 },
  sectionTitle: { fontSize: 13, marginTop: 16, marginBottom: 6, fontWeight: "bold" },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 3,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  tip: { marginBottom: 4 },
});

interface ReportPdfProps {
  monthLabel: string;
  summary: string;
  tips: string[];
  totalThisMonth: number;
  spendByCategory: { category: string; total: number }[];
  budgetVsActual: { category: string; limit: number; spent: number }[];
}

const currency = (n: number) => `Rs. ${n.toFixed(2)}`;

export function ReportPdf({
  monthLabel,
  summary,
  tips,
  totalThisMonth,
  spendByCategory,
  budgetVsActual,
}: ReportPdfProps) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>ExpenseAI — Monthly Report</Text>
        <Text style={styles.subtitle}>
          {monthLabel} · Total spent: {currency(totalThisMonth)}
        </Text>

        <Text style={styles.sectionTitle}>Summary</Text>
        <Text>{summary}</Text>

        {tips.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Savings Tips</Text>
            {tips.map((tip, i) => (
              <Text key={i} style={styles.tip}>
                • {tip}
              </Text>
            ))}
          </>
        )}

        <Text style={styles.sectionTitle}>Spend by Category</Text>
        {spendByCategory.map((s) => (
          <View key={s.category} style={styles.row}>
            <Text>{categoryLabel(s.category)}</Text>
            <Text>{currency(s.total)}</Text>
          </View>
        ))}

        {budgetVsActual.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Budget vs Actual</Text>
            {budgetVsActual.map((b) => (
              <View key={b.category} style={styles.row}>
                <Text>{categoryLabel(b.category)}</Text>
                <Text>
                  {currency(b.spent)} / {currency(b.limit)}
                </Text>
              </View>
            ))}
          </>
        )}
      </Page>
    </Document>
  );
}