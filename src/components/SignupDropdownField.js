import { useState } from 'react';
import { FlatList, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { colors, fontFamilies, styles } from './ui';

export default function SignupDropdownField({ label, placeholder, value, options, onSelect, inputStyle, disabled = false, allowCustom = false }) {
  const [visible, setVisible] = useState(false);
  const [query, setQuery] = useState('');
  const matchingOptions = options.filter((option) => option.toLowerCase().includes(query.trim().toLowerCase()));
  const canAddCustom = allowCustom && query.trim() && !options.some((option) => option.toLowerCase() === query.trim().toLowerCase());

  function close() {
    setVisible(false);
    setQuery('');
  }

  function choose(option) {
    onSelect(option);
    close();
  }

  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => setVisible(true)}
        style={[inputStyle, { alignItems: 'center', flexDirection: 'row', height: 36, justifyContent: 'space-between', opacity: disabled ? 0.55 : 1 }]}
      >
        <Text style={{ color: value ? colors.ink : '#858B94', fontFamily: fontFamilies.regular, fontSize: 12 }}>{value || placeholder}</Text>
        <Text style={{ color: colors.deep, fontSize: 18 }}>▾</Text>
      </Pressable>
      <Modal animationType="fade" onRequestClose={close} transparent visible={visible}>
        <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
          <Pressable onPress={close} style={{ backgroundColor: 'rgba(0,0,0,0.4)', bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 }} />
          <View style={{ backgroundColor: colors.white, borderRadius: 16, maxHeight: '78%', padding: 16 }}>
            <Text style={[styles.cardTitle, { marginBottom: 10 }]}>{label}</Text>
            <TextInput autoCapitalize="words" onChangeText={setQuery} placeholder="Search or choose an option" placeholderTextColor="#858B94" style={[inputStyle, { height: 42, marginBottom: 10 }]} value={query} />
            <FlatList
              keyboardShouldPersistTaps="handled"
              data={matchingOptions}
              keyExtractor={(item) => item}
              ListEmptyComponent={<Text style={styles.bodySmall}>No matching options.</Text>}
              renderItem={({ item }) => (
                <Pressable onPress={() => choose(item)} style={{ borderBottomColor: colors.line, borderBottomWidth: 1, minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}>
                  <Text style={styles.bodyText}>{item}</Text>
                </Pressable>
              )}
            />
            {canAddCustom ? (
              <Pressable onPress={() => choose(query.trim())} style={{ borderTopColor: colors.line, borderTopWidth: 1, minHeight: 48, justifyContent: 'center' }}>
                <Text style={{ color: colors.deep, fontFamily: fontFamilies.semibold }}>Use “{query.trim()}”</Text>
              </Pressable>
            ) : null}
            <Pressable accessibilityRole="button" onPress={close} style={{ alignItems: 'center', marginTop: 8, minHeight: 40, justifyContent: 'center' }}>
              <Text style={{ color: colors.deep, fontFamily: fontFamilies.semibold }}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}
