import useCustomTheme from "@src/hooks/useCustomTheme";
import { useAppSelector } from "@src/redux/store/hooks";
import { RootState } from "@src/redux/store/store";
import React, { useEffect, useRef } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Animated,
  useWindowDimensions,
} from "react-native";

interface LogoutConfirmationModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

const DeleteConfirmationModal: React.FC<LogoutConfirmationModalProps> = ({
  visible,
  onClose,
  onConfirm,
}) => {
  const scaleValue = useRef(new Animated.Value(0)).current;
  const { colors } = useCustomTheme();
  const { width } = useWindowDimensions();
  const { theme } = useAppSelector((state: RootState) => state.theme);

  useEffect(() => {
    if (visible) {
      Animated.spring(scaleValue, {
        toValue: 1,
        useNativeDriver: true,
      }).start();
    } else {
      scaleValue.setValue(0);
    }
  }, [visible]);

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        {/* THIS captures taps outside to close */}
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={StyleSheet.absoluteFill} />
        </TouchableWithoutFeedback>

        <Animated.View
          style={[
            styles.modalContainer,
            { transform: [{ scale: scaleValue }], width: width - 50 },
          ]}
        >
          <Text style={[styles.heading, { color: colors.Primary }]}>
            Delete Account
          </Text>
          <Text
            style={[
              styles.description,
              { color: theme == "light" ? colors.Black : colors.White },
            ]}
          >
            Are you sure you want to delete your account?
          </Text>

          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
              <Text
                style={[
                  styles.cancelButtonText,
                  { color: theme == "light" ? colors.Black : colors.White },
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.logoutButton, { backgroundColor: colors.Primary }]}
              onPress={onConfirm}
            >
              <Text style={styles.logoutButtonText}>{`Yes, I'm sure`}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 30,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  heading: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 10,
    textAlign: "center",
    color: "#333",
  },
  description: {
    fontSize: 16,
    textAlign: "center",
    color: "#666",
    marginBottom: 20,
  },
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: "#e0e0e0",
    paddingVertical: 12,
    borderRadius: 10,
    marginRight: 10,
  },
  logoutButton: {
    flex: 1,
    backgroundColor: "#ff4d4d",
    paddingVertical: 12,
    borderRadius: 10,
    marginLeft: 10,
  },
  cancelButtonText: {
    fontSize: 18,
    color: "#333",
    textAlign: "center",
    fontWeight: "600",
  },
  logoutButtonText: {
    fontSize: 18,
    color: "#fff",
    textAlign: "center",
    fontWeight: "600",
  },
});

export default DeleteConfirmationModal;
