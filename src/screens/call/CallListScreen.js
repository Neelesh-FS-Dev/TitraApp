/* eslint-disable react-native/no-unused-styles */
import React, {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  StyleSheet,
  View,
  Animated,
  Easing,
  TextInput,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import useCustomTheme from "@src/hooks/useCustomTheme";
import useIsRTL from "@src/hooks/useIsRTL";
import { useAppSelector } from "@src/redux/store/hooks";

import FlatListComponent from "./components/FlatListComponent";
import { getDB, readCalls } from "../../database/db";
import helper from "@src/utils/helpers";
import AudioService from "@src/services/audioService";

const CallListScreen = ({ navigation }) => {
  const { isRTL } = useIsRTL();
  const { colors } = useCustomTheme();

  const [data, setData] = useState([]);
  const [dataBackup, setDataBackup] = useState([]);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);

  const searchAnim = useRef(new Animated.Value(0)).current;
  const inputFadeAnim = useRef(new Animated.Value(0)).current;
  const inputRef = useRef(null);

  const { contacts } = useAppSelector((state) => state.contact);
  const db = getDB();

  /* ---------------------------------- */
  /* 🔥 IMPORTANT CLEANUP ON FOCUS       */
  /* ---------------------------------- */
  useFocusEffect(
    useCallback(() => {
      // Stop any leftover audio session
      AudioService.stopRingtone(); // <-- fixed

      fetchAllCalls();
    }, [contacts])
  );

  /* ---------------------------------- */
  /* Fetch Calls                        */
  /* ---------------------------------- */
  const fetchAllCalls = async () => {
    try {
      const fetched = await readCalls(db);
      const grouped = await helper.groupCallData(fetched, contacts);
      setData(grouped);
      setDataBackup(grouped);
    } catch (e) {
      console.log("Failed to load calls:", e);
    }
  };

  /* ---------------------------------- */
  /* Search Logic                       */
  /* ---------------------------------- */
  useEffect(() => {
    const q = deferredQuery.toLowerCase();
    const normalize = (str) => str?.replace(/\D/g, "");

    const nameMatched = dataBackup.filter((item) =>
      item?.sender_name?.toLowerCase()?.includes(q)
    );

    if (nameMatched.length) {
      setData(nameMatched);
    } else {
      const phoneMatched = dataBackup.filter((item) =>
        normalize(item?.titra_no)?.includes(normalize(q))
      );
      setData(phoneMatched);
    }
  }, [deferredQuery, dataBackup]);

  /* ---------------------------------- */
  /* Open Call                          */
  /* ---------------------------------- */
  const openCall = (item) => {
    navigation.navigate("CallScreen", { callData: item });
  };

  /* ---------------------------------- */
  /* Search Animation                   */
  /* ---------------------------------- */
  const openSearch = () => {
    Animated.parallel([
      Animated.timing(searchAnim, {
        toValue: 1,
        duration: 250,
        useNativeDriver: false,
        easing: Easing.out(Easing.ease),
      }),
      Animated.timing(inputFadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => inputRef.current?.focus());
  };

  const closeSearch = () => {
    Animated.parallel([
      Animated.timing(searchAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: false,
      }),
      Animated.timing(inputFadeAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setQuery("");
      setData(dataBackup);
    });
  };

  const inputWidth = searchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "85%"],
  });

  const styles = useRTLStyles(isRTL, colors);

  return (
    <View style={styles.container}>
      {/* Search Input */}
      <Animated.View style={[styles.searchInput, { width: inputWidth }]}>
        <Animated.View style={{ opacity: inputFadeAnim }}>
          <TextInput
            ref={inputRef}
            value={query}
            onChangeText={setQuery}
            placeholder="Search calls"
            style={styles.input}
          />
        </Animated.View>
      </Animated.View>

      {/* Call List */}
      <FlatListComponent
        data={data}
        onPressItem={openCall}
      />
    </View>
  );
};

const useRTLStyles = (isRTL, colors) =>
  useMemo(
    () =>
      StyleSheet.create({
        container: {
          flex: 1,
          backgroundColor: colors.background,
        },
        searchInput: {
          height: 48,
          marginHorizontal: 16,
          marginTop: 12,
          borderRadius: 12,
          backgroundColor: colors.card,
          justifyContent: "center",
          paddingHorizontal: 12,
        },
        input: {
          fontSize: 16,
          color: colors.text,
        },
      }),
    [isRTL, colors]
  );

export default React.memo(CallListScreen);
