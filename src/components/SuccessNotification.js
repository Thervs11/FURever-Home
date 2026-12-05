import { Modal, Pressable, Text, View } from 'react-native';
import { fontFamilies } from './ui';

/** @param {{ visible: boolean, title: string, onClose: () => void, onGoHome: () => void }} props */
export default function SuccessNotification({ visible, title, onClose, onGoHome }) {
  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <View accessibilityViewIsModal style={{ alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.78)', flex: 1, justifyContent: 'center', paddingHorizontal: 24 }}>
        <View style={{ alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 28, maxWidth: 430, paddingBottom: 14, paddingHorizontal: 12, paddingTop: 52, position: 'relative', width: '100%' }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close success notification" onPress={onClose} style={{ alignItems: 'center', height: 44, justifyContent: 'center', position: 'absolute', right: 10, top: 6, width: 44 }}>
            <Text style={{ color: '#000000', fontFamily: fontFamilies.bold, fontSize: 32, lineHeight: 36 }}>×</Text>
          </Pressable>

          <View accessibilityLabel="User profile" style={{ alignItems: 'center', borderColor: '#F27645', borderRadius: 62, borderWidth: 12, height: 124, justifyContent: 'center', overflow: 'hidden', width: 124 }}>
            <View style={{ backgroundColor: '#F27645', borderRadius: 24, height: 48, position: 'absolute', top: 6, width: 48 }} />
            <View style={{ backgroundColor: '#F27645', borderTopLeftRadius: 52, borderTopRightRadius: 52, bottom: -24, height: 68, position: 'absolute', width: 96 }} />
          </View>

          <Text style={{ color: '#080808', fontFamily: fontFamilies.regular, fontSize: 28, marginTop: 14, textAlign: 'center' }}>{title}</Text>
          <View style={{ alignItems: 'center', flexDirection: 'row', gap: 8, marginTop: 6 }}>
            <Text style={{ color: '#080808', fontFamily: fontFamilies.regular, fontSize: 28 }}>Successful!</Text>
            <View style={{ alignItems: 'center', backgroundColor: '#2CCB76', borderRadius: 15, height: 30, justifyContent: 'center', width: 30 }}>
              <Text style={{ color: '#FFFFFF', fontFamily: fontFamilies.bold, fontSize: 23, lineHeight: 26 }}>✓</Text>
            </View>
          </View>

          <Pressable accessibilityRole="button" onPress={onGoHome} style={{ alignItems: 'center', backgroundColor: '#2CCB76', borderRadius: 18, height: 66, justifyContent: 'center', marginTop: 58, width: '100%' }}>
            <Text style={{ color: '#FFFFFF', fontFamily: fontFamilies.regular, fontSize: 22 }}>Go to Home Screen</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
