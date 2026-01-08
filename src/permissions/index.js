import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { PERMISSIONS, RESULTS, requestMultiple, openSettings } from 'react-native-permissions';
import DeviceInfo from 'react-native-device-info';
import { Alert, Platform } from 'react-native';

export const getStoragePermissions = async (onAllowed) => {
	const androidVersion = DeviceInfo.getSystemVersion();
	let versionNumber = parseFloat(androidVersion.split('.')[0]);
	let permissionsToRequest = [];
	switch (Platform.OS) {
		case 'android':
			permissionsToRequest =
				versionNumber <= 12
					? [PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE, PERMISSIONS.ANDROID.WRITE_EXTERNAL_STORAGE]
					: [PERMISSIONS.ANDROID.READ_MEDIA_IMAGES, PERMISSIONS.ANDROID.READ_MEDIA_VIDEO];
			break;
		case 'ios':
			permissionsToRequest = [PERMISSIONS.IOS.PHOTO_LIBRARY];
			break;
		default:
			break;
	}

	const results = await requestMultiple(permissionsToRequest, {
		title: 'App Name',
		message: 'App Name would like access to your Storage'
	});

	let allGranted = true;

	for (const permission in results) {
		switch (results[permission]) {
			case RESULTS.UNAVAILABLE:
				console.log(
					'Permission',
					permission,
					'is not available (on this device / in this context)'
				);
				allGranted = false;
				break;
			case RESULTS.DENIED:
				console.log('Permission', permission, 'is denied');
				allGranted = false;
				break;
			case RESULTS.LIMITED:
				console.log('Permission', permission, 'is limited');
				allGranted = false;
				break;
			case RESULTS.GRANTED:
				console.log('Permission', permission, 'is granted');
				break;
			case RESULTS.BLOCKED:
				console.log('Permission', permission, 'is blocked');
				allGranted = false;
				Alert.alert('Permission Denied', 'Please allow access to ' + permission, [
					{
						text: 'OK',
						onPress: () => {
							openSettings();
						}
					}
				]);
				break;
			default:
				break;
		}
	}

	if (allGranted) {
		onAllowed(true);
	} else {
		onAllowed(false);
	}
};
export const getCameraPermissions = async (onAllowed) => {
	let permissionsToRequest = [];
	switch (Platform.OS) {
		case 'android':
			permissionsToRequest = [PERMISSIONS.ANDROID.CAMERA];

			break;
		case 'ios':
			permissionsToRequest = [PERMISSIONS.IOS.CAMERA];
			break;
		default:
			break;
	}

	const results = await requestMultiple(permissionsToRequest, {
		title: 'App Name',
		message: 'App Name would like access to your Storage'
	});

	let allGranted = true;

	for (const permission in results) {
		switch (results[permission]) {
			case RESULTS.UNAVAILABLE:
				console.log(
					'Permission',
					permission,
					'is not available (on this device / in this context)'
				);
				allGranted = false;
				break;
			case RESULTS.DENIED:
				console.log('Permission', permission, 'is denied');
				allGranted = false;
				break;
			case RESULTS.LIMITED:
				console.log('Permission', permission, 'is limited');
				allGranted = false;
				break;
			case RESULTS.GRANTED:
				console.log('Permission', permission, 'is granted');
				break;
			case RESULTS.BLOCKED:
				console.log('Permission', permission, 'is blocked');
				allGranted = false;
				Alert.alert('Permission Denied', 'Please allow access to ' + permission, [
					{
						text: 'OK',
						onPress: () => {
							openSettings();
						}
					}
				]);
				break;
			default:
				break;
		}
	}

	if (allGranted) {
		onAllowed(true);
	} else {
		onAllowed(false);
	}
};
export const getLocationPermissions = async (onAllowed) => {
	let permissionsToRequest = [];

	switch (Platform.OS) {
		case 'android':
			permissionsToRequest = [
				PERMISSIONS.ANDROID.ACCESS_COARSE_LOCATION,
				PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION
			];
			break;
		case 'ios':
			permissionsToRequest = [PERMISSIONS.IOS.LOCATION_WHEN_IN_USE];
			break;
		default:
			break;
	}

	const results = await requestMultiple(permissionsToRequest, {
		title: 'DemoApp',
		message: 'DemoApp would like access to your location'
	});

	let allGranted = true;

	for (const permission in results) {
		switch (results[permission]) {
			case RESULTS.UNAVAILABLE:
				console.log(
					'Permission',
					permission,
					'is not available (on this device / in this context)'
				);
				allGranted = false;
				break;
			case RESULTS.DENIED:
				console.log('Permission', permission, 'is denied');
				allGranted = false;
				break;
			case RESULTS.LIMITED:
				console.log('Permission', permission, 'is limited');
				allGranted = false;
				break;
			case RESULTS.GRANTED:
				console.log('Permission', permission, 'is granted');
				break;
			case RESULTS.BLOCKED:
				console.log('Permission', permission, 'is blocked');
				allGranted = false;
				Alert.alert('Permission Denied', 'Please allow access to ' + permission, [
					{
						text: 'OK',
						onPress: () => {
							openSettings();
						}
					}
				]);
				break;
			default:
				break;
		}
	}

	if (allGranted) {
		onAllowed(true);
	} else {
		onAllowed(false);
	}
};
export const getAudioRecordingPermissions = async (onAllowed) => {
	let permissionsToRequest = [];

	switch (Platform.OS) {
		case 'android':
			permissionsToRequest = [
				PERMISSIONS.ANDROID.RECORD_AUDIO,
				PERMISSIONS.ANDROID.READ_MEDIA_AUDIO
			];
			break;
		case 'ios':
			permissionsToRequest = [PERMISSIONS.IOS.MICROPHONE];
			break;
		default:
			break;
	}

	const results = await requestMultiple(permissionsToRequest, {
		title: 'DemoApp',
		message: 'DemoApp would like access to your microphone for audio recording'
	});

	let allGranted = true;

	for (const permission in results) {
		switch (results[permission]) {
			case RESULTS.UNAVAILABLE:
				console.log(
					'Permission',
					permission,
					'is not available (on this device / in this context)'
				);
				allGranted = false;
				break;
			case RESULTS.DENIED:
				console.log('Permission', permission, 'is denied');
				allGranted = false;
				break;
			case RESULTS.LIMITED:
				console.log('Permission', permission, 'is limited');
				allGranted = false;
				break;
			case RESULTS.GRANTED:
				console.log('Permission', permission, 'is granted');
				break;
			case RESULTS.BLOCKED:
				console.log('Permission', permission, 'is blocked');
				allGranted = false;
				Alert.alert('Permission Denied', 'Please allow access to ' + permission, [
					{
						text: 'OK',
						onPress: () => {
							openSettings();
						}
					}
				]);
				break;
			default:
				break;
		}
	}

	if (allGranted) {
		onAllowed(true);
	} else {
		onAllowed(false);
	}
};
export const getContactPermissions = async (onAllowed) => {
	let permissionsToRequest = [];

	switch (Platform.OS) {
		case 'android':
			permissionsToRequest = [PERMISSIONS.ANDROID.READ_CONTACTS];
			break;
		case 'ios':
			permissionsToRequest = [PERMISSIONS.IOS.CONTACTS];
			break;
		default:
			break;
	}

	const results = await requestMultiple(permissionsToRequest, {
		title: 'DemoApp',
		message: 'DemoApp would like access to your contacts'
	});

	let allGranted = true;

	for (const permission in results) {
		switch (results[permission]) {
			case RESULTS.UNAVAILABLE:
				console.log(
					'Permission',
					permission,
					'is not available (on this device / in this context)'
				);
				allGranted = false;
				break;
			case RESULTS.DENIED:
				console.log('Permission', permission, 'is denied');
				allGranted = false;
				break;
			case RESULTS.LIMITED:
				console.log('Permission', permission, 'is limited');
				allGranted = false;
				break;
			case RESULTS.GRANTED:
				console.log('Permission', permission, 'is granted');
				break;
			case RESULTS.BLOCKED:
				console.log('Permission', permission, 'is blocked');
				allGranted = false;
				Alert.alert('Permission Denied', 'Please allow access to ' + permission, [
					{
						text: 'OK',
						onPress: () => {
							openSettings();
						}
					}
				]);
				break;
			default:
				break;
		}
	}

	if (allGranted) {
		onAllowed(true);
	} else {
		onAllowed(false);
	}
};
export const captureImageFrom_Camera = (onSuccess, onFail) => {
	let options = {
		mediaType: 'photo',
		maxWidth: 800,
		maxHeight: 800
	};
	launchCamera(options, (response) => {
		if (response.didCancel) {
			alert('User cancelled camera picker');
			return;
		} else if (response.errorCode == 'camera_unavailable') {
			alert('Camera not available on device');
			return;
		} else if (response.errorCode == 'permission') {
			alert('Permission not satisfied');
			return;
		} else if (response.errorCode == 'others') {
			alert(response.errorMessage);
			return;
		}
		if (response?.assets) {
			onSuccess(response?.assets[0].uri);
		} else {
			onFail();
		}
	});
};
export const pickImageFrom_Gallery = (onSuccess, onFail) => {
	let options = {
		mediaType: 'photo',
		maxWidth: 800,
		maxHeight: 800
	};
	launchImageLibrary(options, (response) => {
		if (response.didCancel) {
			alert('User cancelled media picker');
			return;
		} else if (response.errorCode == 'camera_unavailable') {
			alert('Camera not available on device');
			return;
		} else if (response.errorCode == 'permission') {
			alert('Permission not satisfied');
			return;
		} else if (response.errorCode == 'others') {
			alert(response.errorMessage);
			return;
		}
		if (response?.assets) {
			console.log('Here is my Complete Response', response?.assets[0]);
			onSuccess(response?.assets[0].uri);
		} else {
			onFail();
		}
	});
};

export const pickImageMediaData = (onSuccess, onFail) => {
	getStoragePermissions((allowed) => {
		if (allowed) {
			let options = {
				mediaType: 'mixed',
				maxWidth: 800,
				maxHeight: 800
			};
			launchImageLibrary(options, (response) => {
				if (response.didCancel) {
					alert('User cancelled media picker');
					return;
				} else if (response.errorCode == 'camera_unavailable') {
					alert('Camera not available on device');
					return;
				} else if (response.errorCode == 'permission') {
					alert('Permission not satisfied');
					return;
				} else if (response.errorCode == 'others') {
					alert(response.errorMessage);
					return;
				}
				if (response?.assets) {
					console.log('Here is my Complete Response', response?.assets[0]);
					onSuccess(response?.assets[0]);
				} else {
					onFail();
				}
			});
		} else {
			Alert.alert('Permission Required', 'Storage Permission is Required');
		}
	});
};

export const pickMultipleImageMediaData = (onSuccess, onFail) => {
	getStoragePermissions((allowed) => {
		if (allowed) {
			let options = {
				mediaType: 'mixed',
				maxWidth: 800,
				maxHeight: 800,
				selectionLimit: 10, // Allow up to 10 media files like WhatsApp
				quality: 0.8
			};
			launchImageLibrary(options, (response) => {
				if (response.didCancel) {
					alert('User cancelled media picker');
					return;
				} else if (response.errorCode == 'camera_unavailable') {
					alert('Camera not available on device');
					return;
				} else if (response.errorCode == 'permission') {
					alert('Permission not satisfied');
					return;
				} else if (response.errorCode == 'others') {
					alert(response.errorMessage);
					return;
				}
				if (response?.assets && response.assets.length > 0) {
					console.log('Multiple media selected:', response.assets);
					onSuccess(response.assets);
				} else {
					onFail();
				}
			});
		} else {
			Alert.alert('Permission Required', 'Storage Permission is Required');
		}
	});
};
