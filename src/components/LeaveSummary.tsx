import { ReactNode, useState } from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Svg, { Circle, G } from "react-native-svg";
import { colors, fonts, shape, tabular } from "../theme/colors";
import { cursorPointer } from "../theme/webCursor";
import { formatDayNumber } from "../utils/format";
import { getLuxembourgCompensatoryHolidays } from "../utils/luxembourgHolidays";
import { Badge } from "./ui/Badge";
import { Card, CardHeader } from "./ui/Card";
import { Icon } from "./ui/Icon";

type Props = {
  year: string;
  initialLeave: number;
  carriedOver: number;
  csupp: number;
  publicHolidays: number;
  holidayIsManual: boolean;
  total: number;
  taken: number;
  remaining: number;
  previousYear?: string;
};

const TAKEN_COLOR = colors.primary;
const REMAINING_COLOR = "#E3E7EE";

// Anneau pris / restant. En dépassement, l'anneau entier passe en rouge.
function Donut({ taken, remaining, size }: { taken: number; remaining: number; size: number }) {
  const stroke = Math.round(size * 0.12);
  const r = (size - stroke) / 2;
  const c = size / 2;
  const circumference = 2 * Math.PI * r;
  const isNegative = remaining < 0;
  const scale = Math.max(taken + Math.max(remaining, 0), 0.0001);
  const takenLen = isNegative ? circumference : (Math.max(taken, 0) / scale) * circumference;
  const remainingLen = circumference - takenLen;
  // Écart de 2 px (couleur de la carte) entre les deux segments, uniquement s'il y en a deux.
  const gap = takenLen > 0 && remainingLen > 0 ? 2 : 0;

  const arc = (length: number, offset: number, color: string, key: string) =>
    length > 0 ? (
      <Circle
        key={key}
        cx={c}
        cy={c}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeDasharray={`${Math.max(0, length - gap)} ${circumference}`}
        strokeDashoffset={-offset}
      />
    ) : null;

  return (
    <Svg testID="leave-donut" width={size} height={size}>
      <G rotation={-90} origin={`${c}, ${c}`}>
        {takenLen === 0 && remainingLen === 0 ? (
          <Circle cx={c} cy={c} r={r} fill="none" stroke={REMAINING_COLOR} strokeWidth={stroke} />
        ) : null}
        {arc(takenLen, gap / 2, isNegative ? colors.danger : TAKEN_COLOR, "taken")}
        {arc(remainingLen, takenLen + gap / 2, REMAINING_COLOR, "remaining")}
      </G>
    </Svg>
  );
}

function Row({
  op,
  label,
  value,
  swatch,
  accessory,
  strong = false,
  emphasis = false,
  danger = false,
  testID,
}: {
  op?: string;
  label: string;
  value: ReactNode;
  swatch?: string;
  accessory?: ReactNode;
  strong?: boolean;
  emphasis?: boolean;
  danger?: boolean;
  testID?: string;
}) {
  return (
    <View testID={testID} style={[styles.row, strong && styles.rowStrong]}>
      <Text style={styles.op}>{op ?? ""}</Text>
      <View style={styles.key}>
        {swatch ? <View style={[styles.swatch, { backgroundColor: swatch }]} /> : null}
        <Text style={[styles.keyText, strong && styles.keyStrong]}>{label}</Text>
        {accessory}
      </View>
      {typeof value === "number" ? (
        <Text style={[styles.value, strong && styles.valueStrong, emphasis && styles.valueEmphasis, danger && styles.valueDanger]}>
          {formatDayNumber(value)}
        </Text>
      ) : (
        value
      )}
    </View>
  );
}

// Récapitulatif des congés (lecture seule) : anneau pris / restant à gauche, tous les chiffres à droite.
// Conserve les testID kpi-cards, kpi-total, kpi-taken et kpi-remaining.
export function LeaveSummary({
  year,
  initialLeave,
  carriedOver,
  csupp,
  publicHolidays,
  holidayIsManual,
  total,
  taken,
  remaining,
  previousYear,
}: Props) {
  const isMobile = useWindowDimensions().width < 768;
  const [showHolidays, setShowHolidays] = useState(false);
  const isNegative = remaining < 0;
  const donutSize = isMobile ? 156 : 184;
  const holidays = getLuxembourgCompensatoryHolidays(year);

  return (
    <Card testID="kpi-cards" style={[styles.card, isMobile && styles.cardMobile]}>
      <CardHeader
        title="Récapitulatif des congés"
        right={<Text style={styles.hint}>En jours</Text>}
      />

      <View style={[styles.body, isMobile && styles.bodyMobile]}>
        <View style={[styles.chart, isMobile && styles.chartMobile]}>
          <View
            style={{ width: donutSize, height: donutSize }}
            accessibilityRole="image"
            accessibilityLabel={`${formatDayNumber(taken)} jours pris, ${formatDayNumber(remaining)} jours restants sur ${formatDayNumber(total)}`}
          >
            <Donut taken={taken} remaining={remaining} size={donutSize} />
            <View style={styles.center} pointerEvents="none">
              <Text style={[styles.centerValue, isMobile && styles.centerValueMobile, isNegative && styles.valueDanger]}>
                {formatDayNumber(remaining)}
              </Text>
              <Text style={styles.centerLabel}>{Math.abs(remaining) >= 2 ? "jours restants" : "jour restant"}</Text>
            </View>
          </View>
          <Badge
            tone={isNegative ? "danger" : "ok"}
            dot
            label={isNegative ? "Dépassement de solde" : "Disponible à poser"}
            style={styles.status}
          />
        </View>

        <View style={[styles.list, isMobile && styles.listMobile]}>
          <Row label="Solde initial" value={initialLeave} />
          <Row
            op="+"
            label="Reportés"
            accessory={previousYear ? <Badge label={`de ${previousYear}`} /> : null}
            value={carriedOver}
          />
          <Row op="+" label="Csupp" value={csupp} />
          <Row
            op="+"
            label="Fériés"
            value={publicHolidays}
            accessory={
              <>
                <Badge label={holidayIsManual ? "manuel" : "auto"} tone={holidayIsManual ? "cta" : "neutral"} />
                <Pressable
                  testID="holiday-details-toggle"
                  accessibilityRole="button"
                  accessibilityLabel="Détail des fériés récupérables"
                  onPress={() => setShowHolidays((v) => !v)}
                  hitSlop={10}
                  style={[styles.infoButton, cursorPointer]}
                >
                  <Icon name="info" size={14} color={colors.primary} />
                </Pressable>
              </>
            }
          />
          {showHolidays && (
            <View testID="holiday-details" style={styles.holidays}>
              <View style={styles.holidaysHeader}>
                <Text style={styles.holidaysTitle}>Jours fériés récupérables au Luxembourg ({year})</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Fermer le détail des fériés" style={cursorPointer} onPress={() => setShowHolidays(false)} hitSlop={12}>
                  <Icon name="x" size={15} />
                </Pressable>
              </View>
              {holidays.length === 0 ? (
                <Text style={styles.holidaysEmpty}>Aucun jour férié ne tombait un week-end ou en coïncidence en {year}.</Text>
              ) : (
                holidays.map((item, idx) => (
                  <View key={idx} style={styles.holidayItem}>
                    <View style={styles.holidayBullet} />
                    <View style={styles.holidayContent}>
                      <Text style={styles.holidayName}>{item.name} ({item.date})</Text>
                      <Text style={styles.holidayDesc}>{item.description}</Text>
                    </View>
                  </View>
                ))
              )}
            </View>
          )}
          <Row testID="kpi-total" op="=" label="Total congés" value={total} strong />
          <Row testID="kpi-taken" op="−" label="Pris" value={taken} swatch={isNegative ? colors.danger : TAKEN_COLOR} />
          <Row testID="kpi-remaining" op="=" label="Restant" value={remaining} swatch={REMAINING_COLOR} strong emphasis danger={isNegative} />
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { paddingTop: 18, paddingHorizontal: 22, paddingBottom: 14 },
  cardMobile: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10 },
  hint: { fontFamily: fonts.base, fontSize: 12.5, color: colors.textSecondary },
  body: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 32, rowGap: 16, marginTop: 10 },
  bodyMobile: { flexDirection: "column", flexWrap: "nowrap", alignItems: "stretch", marginTop: 12 },
  chart: { flexGrow: 1, flexBasis: 220, alignItems: "center", justifyContent: "center", gap: 14, paddingVertical: 8 },
  chartMobile: { flexGrow: 0, flexBasis: "auto", alignSelf: "stretch", paddingVertical: 0 },
  center: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  centerValue: { fontFamily: fonts.base, fontSize: 40, fontWeight: "700", letterSpacing: -1.2, color: colors.textPrimary, lineHeight: 44, ...tabular },
  centerValueMobile: { fontSize: 34, lineHeight: 38 },
  centerLabel: { fontFamily: fonts.base, fontSize: 12.5, color: colors.textSecondary, marginTop: 2 },
  status: { alignSelf: "center" },
  list: { flexGrow: 1.4, flexBasis: 320, minWidth: 0, maxWidth: 560 },
  listMobile: { flexGrow: 0, flexBasis: "auto", alignSelf: "stretch", maxWidth: "100%" },
  row: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 42, borderBottomWidth: 1, borderBottomColor: colors.divider },
  rowStrong: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: -1 },
  op: { width: 14, textAlign: "center", fontFamily: fonts.base, fontSize: 14, fontWeight: "700", color: colors.textFaint },
  key: { flex: 1, flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
  swatch: { width: 10, height: 10, borderRadius: 3 },
  keyText: { fontFamily: fonts.base, fontSize: 14, color: colors.textBody },
  keyStrong: { fontWeight: "700", color: colors.textPrimary },
  value: { fontFamily: fonts.base, fontSize: 15, fontWeight: "600", color: colors.textPrimary, minWidth: 60, textAlign: "right", ...tabular },
  valueStrong: { fontWeight: "700" },
  valueEmphasis: { fontSize: 18 },
  valueDanger: { color: colors.danger },
  infoButton: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: colors.primarySoft },
  holidays: { marginVertical: 10, padding: 14, borderRadius: shape.row, backgroundColor: colors.canvas, borderWidth: 1, borderColor: colors.border },
  holidaysHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 6 },
  holidaysTitle: { flex: 1, fontFamily: fonts.base, fontSize: 13.5, fontWeight: "700", color: colors.textPrimary },
  holidaysEmpty: { fontFamily: fonts.base, fontSize: 13.5, color: colors.textSecondary },
  holidayItem: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginTop: 8 },
  holidayBullet: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.cta, marginTop: 7 },
  holidayContent: { flex: 1 },
  holidayName: { fontFamily: fonts.base, fontSize: 13.5, fontWeight: "600", color: colors.textPrimary },
  holidayDesc: { fontFamily: fonts.base, fontSize: 12.5, color: colors.textSecondary },
});
