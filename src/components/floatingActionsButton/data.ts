import Feather from 'react-native-vector-icons/Feather';

export const CIRCLE_SIZE = 38;
export const ICON_SIZE = 24;

export const INITIAL_DIMENSIONS = {
	height: 0,
	width: 0
};

export const getActions = (handlers: {
	onGalleryPress: () => void;
	onCameraPress: () => void;
	onLocationPress: () => void;
	onContactPress: () => void;
	onDocumentPress: () => void;
	onAudioPress: () => void;
}) => [
	{
		name: 'image',
		label: 'Gallery',
		component: Feather,
		color: '#D946EF',
		onPress: handlers.onGalleryPress
	},
	{
		name: 'camera',
		label: 'Camera',
		component: Feather,
		color: '#EC4899',
		onPress: handlers.onCameraPress
	},
	// {
	// 	name: 'map-pin',
	// 	label: 'Location',
	// 	component: Feather,
	// 	color: '#10B981',
	// 	onPress: handlers.onLocationPress
	// },
	// {
	// 	name: 'user',
	// 	label: 'Contact',
	// 	component: Feather,
	// 	color: '#3B82F6',
	// 	onPress: handlers.onContactPress
	// },
	{
		name: 'file-text',
		label: 'Document',
		component: Feather,
		color: '#8B5CF6',
		onPress: handlers.onDocumentPress
	},
	{
		name: 'headphones',
		label: 'Audio',
		component: Feather,
		color: '#F59E0B',
		onPress: handlers.onAudioPress
	}
];
