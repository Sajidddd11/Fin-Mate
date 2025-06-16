import React from 'react';
import { StyleSheet, View } from 'react-native';
import { FAB } from 'react-native-paper';
import { colors } from '../../theme';

const FloatingButton = ({ icon = 'plus', onPress, color = 'white' }) => {
  return (
    <View style={styles.container}>
      <FAB
        style={styles.fab}
        icon={icon}
        color={color}
        onPress={onPress}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    zIndex: 9999,
    elevation: 10,
  },
  fab: {
    backgroundColor: colors.primary.main,
  },
});

export default FloatingButton; 