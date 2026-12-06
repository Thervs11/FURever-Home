import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

export const colors = {
  brand: '#FFA85D',
  coral: '#EB7347',
  peach: '#FEC89A',
  sand: '#FADFBB',
  cream: '#F5F5DC',
  deep: '#9A3412',
  ink: '#1F2937',
  muted: '#4B5563',
  line: '#E5E7EB',
  surface: '#FAFAF7',
  white: '#FFFFFF',
  success: '#15803D',
  danger: '#B91C1C',
  dark: {
    background: '#242321',
    card: '#302D2A',
    input: '#3B3530',
    border: '#51463F',
    primary: '#FFA85D',
    accent: '#EB7347',
    text: '#F5F0E8',
    muted: '#C6B8AA',
  },
};

export const fontFamilies = {
  regular: 'Poppins_400Regular',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
};

/** Brand symbol and wordmark used by the authentication screens. */
/** @param {{ style?: any, markSize?: number }} props */
export function BrandLogo({ style, markSize = 48 }) {
  return (
    <View accessibilityLabel="FURever Home" accessible style={[{ alignItems: 'center', flexDirection: 'row', gap: 10 }, style]}>
      <Image
        accessibilityIgnoresInvertColors
        source={require('../../assets/brand-mark.png')}
        style={{ height: markSize, width: markSize }}
      />
      <View>
        <Text style={{ color: colors.ink, fontFamily: fontFamilies.bold, fontSize: 20, lineHeight: 24 }}>FURever</Text>
        <Text style={{ color: colors.deep, fontFamily: fontFamilies.semibold, fontSize: 10, letterSpacing: 3, marginTop: -1 }}>HOME</Text>
      </View>
    </View>
  );
}

/** Decorative art should never compete with interactive controls. */
export function DecorImage({ source, style, label = '' }) {
  return <Image accessibilityLabel={label || undefined} accessible={Boolean(label)} pointerEvents="none" resizeMode="contain" source={source} style={style} />;
}

/** @param {{ children: any, scroll?: boolean, scrollRef?: any, style?: any, contentStyle?: any }} props */
export function Page({ children, scroll = true, scrollRef, style, contentStyle }) {
  const content = <View style={[styles.content, contentStyle]}>{children}</View>;
  return <SafeAreaView className="flex-1 bg-surface" edges={['top', 'bottom']} style={[styles.page, style]}>
    {scroll ? <ScrollView ref={scrollRef} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">{content}</ScrollView> : <View className="flex-1" style={[styles.content, contentStyle]}>{children}</View>}
  </SafeAreaView>;
}

/** @param {{ title: string, back?: boolean, right?: any }} props */
export function TopBar({ title, back = false, right }) {
  return (
    <View style={styles.topBar}>
      {back ? <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.backButton}><Text style={styles.backText}>‹</Text></Pressable> : null}
      <Text style={styles.topTitle}>{title}</Text>
      {right ? <Text style={styles.topRight}>{right}</Text> : null}
    </View>
  );
}

/** @param {{ eyebrow?: string, title: string, subtitle?: string, right?: any }} props */
export function Heading({ eyebrow, title, subtitle, right }) {
  return (
    <View style={styles.headingBlock}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <View style={styles.headingRow}><Text style={styles.heading}>{title}</Text>{right}</View>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

/** @param {{ children: any, style?: any, title?: string, dashed?: boolean }} props */
export function Card({ children, style, title, dashed = false }) {
  return (
    <View style={[styles.card, dashed && styles.dashedCard, style]}>
      {title ? <Text style={styles.cardTitle}>{title}</Text> : null}
      {children}
    </View>
  );
}

/** @param {{ label?: string, style?: any }} props */
export function PhotoPlaceholder({ label = 'Photo placeholder', style }) {
  return <View accessibilityLabel={label} style={[styles.photo, style]}><Text style={styles.photoText}>{label}</Text></View>;
}

/** @param {{ label: string, tone?: string }} props */
export function Badge({ label, tone = 'neutral' }) {
  const toneStyle = tone === 'success' ? styles.successBadge : tone === 'danger' ? styles.dangerBadge : tone === 'brand' ? styles.brandBadge : styles.neutralBadge;
  return <View style={[styles.badge, toneStyle]}><Text style={styles.badgeText}>{label}</Text></View>;
}

/** @param {{ label: string, onPress?: () => void, variant?: string, disabled?: boolean, loading?: boolean, style?: any }} props */
export function Button({ label, onPress, variant = 'primary', disabled = false, loading = false, style }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: disabled || loading }} className="min-h-12 flex-row items-center justify-center rounded-full px-5" disabled={disabled || loading} onPress={onPress} style={({ pressed }) => [styles.button, variant === 'outline' && styles.outlineButton, variant === 'text' && styles.textButton, (disabled || loading) && styles.disabledButton, pressed && !disabled && !loading && styles.pressed, style]}>
      {loading ? <ActivityIndicator color={variant === 'primary' ? colors.ink : colors.deep} size="small" /> : null}
      <Text style={[styles.buttonText, variant === 'outline' && styles.outlineButtonText, variant === 'text' && styles.textButtonText, (disabled || loading) && styles.disabledButtonText]}>{label}</Text>
    </Pressable>
  );
}

/** @param {{ label?: string, labelRight?: any, rightAccessory?: any, placeholder: string, value?: string, onChangeText?: (value: string) => void, onFocus?: () => void, secureTextEntry?: boolean, multiline?: boolean, editable?: boolean, autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters', autoComplete?: any, importantForAutofill?: any, keyboardType?: any, returnKeyType?: any, error?: string, inputStyle?: any }} props */
export function Field({ label, labelRight, rightAccessory, placeholder, value, onChangeText, onFocus, secureTextEntry, multiline = false, editable = true, autoCapitalize, autoComplete, importantForAutofill, keyboardType, returnKeyType, error, inputStyle }) {
  const input = <TextInput accessibilityLabel={label || placeholder} autoCapitalize={autoCapitalize} autoComplete={autoComplete} importantForAutofill={importantForAutofill} editable={editable} keyboardType={keyboardType} onFocus={onFocus} placeholder={placeholder} placeholderTextColor="#858B94" returnKeyType={returnKeyType} value={value} onChangeText={onChangeText} secureTextEntry={secureTextEntry} multiline={multiline} textAlignVertical={multiline ? 'top' : 'center'} style={rightAccessory ? { color: colors.ink, flex: 1, fontFamily: fontFamilies.regular, fontSize: inputStyle?.fontSize || styles.field.fontSize, minHeight: 34, paddingHorizontal: 0 } : [styles.field, inputStyle, multiline && styles.multilineField, !editable && styles.readonlyField, error && { borderColor: colors.danger }]} />;
  return (
    <View className="gap-y-2" style={styles.fieldWrap}>
      {label ? (labelRight ? <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }}><Text style={styles.fieldLabel}>{label}</Text>{labelRight}</View> : <Text style={styles.fieldLabel}>{label}</Text>) : null}
      {rightAccessory ? <View style={[styles.field, inputStyle, { alignItems: 'center', flexDirection: 'row', paddingRight: 7 }, !editable && styles.readonlyField, error && { borderColor: colors.danger }]}>{input}{rightAccessory}</View> : input}
      {error ? <Text style={{ color: colors.danger, fontFamily: fontFamilies.regular, fontSize: 12 }}>{error}</Text> : null}
    </View>
  );
}

/** @param {{ items: string[], active?: string, onSelect?: (value: string) => void }} props */
export function Chips({ items, active, onSelect }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>{items.map((item) => <Pressable key={item} accessibilityRole="button" onPress={() => onSelect?.(item)} style={[styles.chip, item === active && styles.activeChip]}><Text style={[styles.chipText, item === active && styles.activeChipText]}>{item}</Text></Pressable>)}</ScrollView>;
}

/** @param {{ title: string, action?: string, onPress?: () => void }} props */
export function SectionTitle({ title, action, onPress }) {
  return <View style={styles.sectionTitleRow}><Text style={styles.sectionTitle}>{title}</Text>{action ? <Pressable onPress={onPress}><Text style={styles.linkText}>{action}</Text></Pressable> : null}</View>;
}

/** @param {{ name?: string, species?: string, details?: string, status?: string, onPress?: () => void }} props */
export function PetCard({ name = 'Milo', species = 'Dog', details = '2 years · Male · Cavite', status = 'Available', onPress }) {
  return (
    <Card style={styles.petCard}>
      <PhotoPlaceholder label="Pet photo" style={styles.petPhoto} />
      <View style={styles.petCopy}>
        <View style={styles.inlineBetween}><Text style={styles.petName}>{name}</Text><Badge label={status} tone="brand" /></View>
        <Text style={styles.bodySmall}>{species} · {details}</Text>
        <Button label="View details" variant="outline" onPress={onPress} style={styles.smallButton} />
      </View>
    </Card>
  );
}

/** @param {{ title: string, detail: string, children?: any }} props */
export function EmptyState({ title, detail, children }) {
  return <Card style={styles.emptyState}><View style={styles.emptyMark}><Text style={styles.emptyMarkText}>FH</Text></View><Text style={styles.cardTitle}>{title}</Text><Text style={styles.bodyText}>{detail}</Text>{children}</Card>;
}

export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.surface },
  scrollContent: { flexGrow: 1 },
  content: { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 32, rowGap: 18, width: '100%', maxWidth: 560, alignSelf: 'center' },
  topBar: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 },
  backButton: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 19, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  backText: { color: colors.deep, fontSize: 30, lineHeight: 32, marginTop: -4 },
  topTitle: { flex: 1, textAlign: 'center', color: colors.ink, fontFamily: fontFamilies.semibold, fontSize: 14 },
  topRight: { color: colors.deep, fontSize: 12, fontWeight: '600' },
  headingBlock: { rowGap: 5 },
  eyebrow: { color: colors.deep, fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', columnGap: 8 },
  heading: { color: colors.ink, fontFamily: fontFamilies.semibold, fontSize: 23, lineHeight: 30, flexShrink: 1 },
  subtitle: { color: colors.muted, fontFamily: fontFamilies.regular, fontSize: 13, lineHeight: 19 },
  card: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 16, rowGap: 12 },
  dashedCard: { borderStyle: 'dashed', borderColor: '#A5AAB3' },
  cardTitle: { color: colors.ink, fontFamily: fontFamilies.semibold, fontSize: 15 },
  photo: { minHeight: 136, borderRadius: 10, borderWidth: 1, borderStyle: 'dashed', borderColor: '#A5AAB3', backgroundColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center', padding: 12 },
  photoText: { color: colors.muted, textAlign: 'center', fontSize: 12 },
  badge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5, alignSelf: 'flex-start' },
  badgeText: { color: colors.ink, fontSize: 11, fontWeight: '600' },
  neutralBadge: { backgroundColor: '#E5E7EB' },
  brandBadge: { backgroundColor: '#FFF0E2' },
  successBadge: { backgroundColor: '#DCFCE7' },
  dangerBadge: { backgroundColor: '#FEE2E2' },
  button: { minHeight: 48, paddingHorizontal: 18, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.brand },
  buttonText: { color: colors.ink, fontFamily: fontFamilies.semibold, fontSize: 14, textAlign: 'center' },
  outlineButton: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.ink },
  outlineButtonText: { color: colors.ink },
  textButton: { backgroundColor: 'transparent', minHeight: 40, paddingHorizontal: 4 },
  textButtonText: { color: colors.deep },
  disabledButton: { backgroundColor: '#E5E7EB', borderColor: '#E5E7EB' },
  disabledButtonText: { color: '#6B7280' },
  pressed: { opacity: 0.8 },
  fieldWrap: { rowGap: 7 },
  fieldLabel: { color: colors.ink, fontFamily: fontFamilies.semibold, fontSize: 12 },
  field: { minHeight: 48, paddingHorizontal: 14, borderWidth: 1, borderColor: '#B6BBC4', borderRadius: 12, backgroundColor: colors.white, color: colors.ink, fontFamily: fontFamilies.regular, fontSize: 14 },
  multilineField: { minHeight: 96, paddingTop: 12 },
  readonlyField: { backgroundColor: '#F3F4F6', color: colors.muted },
  chips: { columnGap: 8, paddingVertical: 2 },
  chip: { minHeight: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: '#B6BBC4', justifyContent: 'center', backgroundColor: colors.white },
  activeChip: { backgroundColor: colors.brand, borderColor: colors.brand },
  chipText: { color: colors.ink, fontSize: 12, fontWeight: '500' },
  activeChipText: { fontWeight: '700' },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  linkText: { color: colors.deep, fontSize: 12, fontWeight: '700' },
  petCard: { flexDirection: 'row', alignItems: 'center', padding: 10 },
  petPhoto: { width: 88, minHeight: 88 },
  petCopy: { flex: 1, paddingLeft: 12, rowGap: 8 },
  smallButton: { minHeight: 38, paddingVertical: 6 },
  inlineBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  petName: { color: colors.ink, fontSize: 15, fontWeight: '700', flexShrink: 1 },
  bodySmall: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  bodyText: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  emptyState: { alignItems: 'center', paddingVertical: 24 },
  emptyMark: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFF0E2', alignItems: 'center', justifyContent: 'center' },
  emptyMarkText: { color: colors.deep, fontWeight: '800', fontSize: 12 },
});
