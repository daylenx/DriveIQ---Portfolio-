import { Alert, Platform } from 'react-native';

interface AlertButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

export function crossPlatformAlert(
  title: string,
  message: string,
  buttons?: AlertButton[]
) {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons);
    return;
  }

  if (!buttons || buttons.length === 0) {
    window.alert(`${title}\n\n${message}`);
    return;
  }

  const cancelButton = buttons.find(b => b.style === 'cancel');
  const actionButton = buttons.find(b => b.style !== 'cancel');

  if (actionButton && cancelButton) {
    const confirmed = window.confirm(`${title}\n\n${message}`);
    if (confirmed) {
      actionButton.onPress?.();
    }
  } else if (actionButton) {
    window.alert(`${title}\n\n${message}`);
    actionButton.onPress?.();
  } else {
    window.alert(`${title}\n\n${message}`);
  }
}
