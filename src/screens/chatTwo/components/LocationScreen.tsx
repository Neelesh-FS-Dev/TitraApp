import React, { useEffect, useState } from 'react';
import {
	StyleSheet,
	Text,
	View,
	SafeAreaView,
	TouchableOpacity,
	Alert,
	Platform,
	Image,
	StatusBar,
	Linking
} from 'react-native';
// import * as Location from 'expo-location';
import { useNavigation } from '@react-navigation/native';
import { height, width } from '@src/theme/scaling';
import Colors from '@src/theme/Colors';
import Feather from 'react-native-vector-icons/Feather';
interface LocationData {
	latitude: number;
	longitude: number;
	latitudeDelta: number;
	longitudeDelta: number;
}

const LocationScreen = () => {
	const navigation = useNavigation();
	const [location, setLocation] = useState<LocationData | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		// getCurrentLocation();
	}, []);

	// const getCurrentLocation = async () => {
	//   try {
	//     setLoading(true);
	//     setError(null);

	//     // Request location permissions
	//     const { status } = await Location.requestForegroundPermissionsAsync();
	//     if (status !== 'granted') {
	//       setError('Location permission denied');
	//       Alert.alert(
	//         'Permission Required',
	//         'Please enable location permissions to use this feature.',
	//         [{ text: 'OK' }]
	//       );
	//       return;
	//     }

	//     // Get current position
	//     const currentLocation = await Location.getCurrentPositionAsync({
	//       accuracy: Location.Accuracy.High,
	//     });

	//     setLocation({
	//       latitude: currentLocation.coords.latitude,
	//       longitude: currentLocation.coords.longitude,
	//       latitudeDelta: 0.01,
	//       longitudeDelta: 0.01,
	//     });
	//   } catch (err) {
	//     console.error('Error getting location:', err);
	//     setError('Failed to get current location');
	//   } finally {
	//     setLoading(false);
	//   }
	// };

	const handleShareLocation = () => {
		if (location) {
			console.log('Sharing location:', location);
			navigation.goBack();
		}
	};

	const handleClose = () => {
		navigation.goBack();
	};

	return (
		<SafeAreaView style={styles.container}>
			<StatusBar barStyle='dark-content' backgroundColor={Colors.white} />

			{/* Header */}
			<View style={styles.header}>
				<TouchableOpacity onPress={handleClose} style={styles.closeButton}>
					<Feather name='x' size={24} color={Colors.black} />
				</TouchableOpacity>
				<Text style={styles.headerTitle}>Share Location</Text>
				<View style={styles.placeholder} />
			</View>

			{/* Map */}
			<View style={styles.mapContainer}>
				{loading ? (
					<View style={styles.loadingContainer}>
						<Text style={styles.loadingText}>Getting your location...</Text>
					</View>
				) : error ? (
					<View style={styles.errorContainer}>
						<Feather name='map-pin' size={48} color={Colors.gray} />
						<Text style={styles.errorText}>{error}</Text>
						<TouchableOpacity onPress={getCurrentLocation} style={styles.retryButton}>
							<Text style={styles.retryText}>Try Again</Text>
						</TouchableOpacity>
					</View>
				) : location ? (
					<View style={styles.mapContainer}>
						<View style={styles.mapPlaceholder}>
							<Feather name='map-pin' size={48} color={Colors.primary} />
							<Text style={styles.locationTitle}>Your Current Location</Text>
							<Text style={styles.coordinatesText}>Latitude: {location.latitude.toFixed(6)}</Text>
							<Text style={styles.coordinatesText}>Longitude: {location.longitude.toFixed(6)}</Text>
							<TouchableOpacity
								style={styles.openMapsButton}
								onPress={() => {
									const url = Platform.select({
										ios: `maps:0,0?q=${location.latitude},${location.longitude}`,
										android: `geo:0,0?q=${location.latitude},${location.longitude}`
									});
									if (url) {
										Linking.openURL(url);
									}
								}}
							>
								<Text style={styles.openMapsText}>Open in Maps</Text>
							</TouchableOpacity>
						</View>
					</View>
				) : null}
			</View>

			{/* Bottom Sheet */}
			<View style={styles.bottomSheet}>
				<View style={styles.bottomSheetContent}>
					<TouchableOpacity style={styles.shareButton} onPress={handleShareLocation}>
						<View
							style={{
								height: 44,
								width: 44,
								borderRadius: 22,
								backgroundColor: Colors.primary,
								justifyContent: 'center',
								alignItems: 'center'
							}}
						>
							<Image
								source={require('@src/assets/images/location.png')}
								style={{ height: 20, width: 20, tintColor: Colors.white }}
							/>
						</View>
						<Text style={styles.shareButtonText}>Share Current Location</Text>
					</TouchableOpacity>
				</View>
			</View>
		</SafeAreaView>
	);
};

export default LocationScreen;

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: Colors.white
	},
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingHorizontal: 16,
		paddingVertical: 12,
		borderBottomWidth: 1,
		borderBottomColor: Colors.gray
	},
	closeButton: {
		padding: 8
	},
	headerTitle: {
		fontSize: 18,
		fontWeight: '600',
		color: Colors.black
	},
	placeholder: {
		width: 40
	},
	mapContainer: {
		flex: 1,
		backgroundColor: Colors.whiteA
	},
	map: {
		width: '100%',
		height: '100%'
	},
	mapPlaceholder: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: Colors.whiteA,
		paddingHorizontal: 32
	},
	locationTitle: {
		fontSize: 20,
		fontWeight: '600',
		color: Colors.black,
		marginTop: 16,
		marginBottom: 24,
		textAlign: 'center'
	},
	coordinatesText: {
		fontSize: 16,
		color: Colors.gray,
		marginBottom: 8,
		textAlign: 'center'
	},
	openMapsButton: {
		backgroundColor: Colors.primary,
		paddingHorizontal: 24,
		paddingVertical: 12,
		borderRadius: 8,
		marginTop: 24
	},
	openMapsText: {
		color: Colors.white,
		fontSize: 16,
		fontWeight: '600'
	},
	loadingContainer: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: Colors.whiteA
	},
	loadingText: {
		fontSize: 16,
		color: Colors.gray,
		marginTop: 16
	},
	errorContainer: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: Colors.whiteA,
		paddingHorizontal: 32
	},
	errorText: {
		fontSize: 16,
		color: Colors.gray,
		textAlign: 'center',
		marginTop: 16,
		marginBottom: 24
	},
	retryButton: {
		backgroundColor: Colors.primary,
		paddingHorizontal: 24,
		paddingVertical: 12,
		borderRadius: 8
	},
	retryText: {
		color: Colors.white,
		fontSize: 16,
		fontWeight: '600'
	},
	bottomSheet: {
		backgroundColor: Colors.white,
		borderTopLeftRadius: 20,
		borderTopRightRadius: 20,
		shadowColor: Colors.black,
		shadowOffset: {
			width: 0,
			height: -2
		},
		shadowOpacity: 0.1,
		shadowRadius: 8,
		elevation: 8
	},
	bottomSheetContent: {
		alignItems: 'center',
		paddingVertical: 20,
		paddingHorizontal: 24
	},
	locationCircle: {
		width: 64,
		height: 64,
		borderRadius: 32,
		backgroundColor: Colors.primary,
		justifyContent: 'center',
		alignItems: 'center',
		marginBottom: 16
	},
	shareText: {
		fontSize: 18,
		fontWeight: '600',
		color: Colors.black,
		marginBottom: 24,
		textAlign: 'center'
	},
	shareButton: {
		flexDirection: 'row',
		alignItems: 'center',

		gap: 10,
		width: '100%',
		paddingVertical: 16,
		borderRadius: 12,
		minWidth: width * 0.7
	},
	shareButtonText: {
		color: Colors.black,
		fontSize: 16,
		fontWeight: '600',
		textAlign: 'center'
	}
});
