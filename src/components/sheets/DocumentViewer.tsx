import React, { useState } from 'react';
import {
	Modal,
	View,
	StyleSheet,
	TouchableOpacity,
	Text,
	ActivityIndicator,
	StatusBar,
	Platform,
	Share
} from 'react-native';
import { WebView } from 'react-native-webview';
import Ionicons from 'react-native-vector-icons/Ionicons';
import useCustomTheme from '@src/hooks/useCustomTheme';

interface DocumentViewerProps {
	visible: boolean;
	fileUrl: string;
	fileName: string;
	fileType: string;
	onClose: () => void;
}

const DocumentViewer: React.FC<DocumentViewerProps> = ({
	visible,
	fileUrl,
	fileName,
	fileType,
	onClose
}) => {
	const { colors } = useCustomTheme();
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(false);

	// Determine viewer URL based on file type
	const getViewerUrl = () => {
		// For PDFs, use Google Docs Viewer
		if (fileType === 'application/pdf' || fileName.toLowerCase().endsWith('.pdf')) {
			// Use Google Docs Viewer for PDFs
			return `https://docs.google.com/viewer?url=${encodeURIComponent(fileUrl)}&embedded=true`;
		}

		// For Office documents (Word, Excel, PowerPoint), use Microsoft Office Online Viewer
		if (
			fileType?.includes('word') ||
			fileType?.includes('document') ||
			fileType?.includes('sheet') ||
			fileType?.includes('presentation') ||
			fileName.toLowerCase().match(/\.(doc|docx|xls|xlsx|ppt|pptx)$/)
		) {
			// Microsoft Office Online Viewer
			return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(fileUrl)}`;
		}

		// Fallback to Google Docs Viewer for other types
		return `https://docs.google.com/viewer?url=${encodeURIComponent(fileUrl)}&embedded=true`;
	};

	const handleShare = async () => {
		try {
			await Share.share({
				message: `Check out this file: ${fileName}`,
				url: fileUrl,
				title: fileName
			});
		} catch (error) {
			console.error('Error sharing file:', error);
		}
	};

	const handleError = () => {
		setError(true);
		setLoading(false);
	};

	const handleLoad = () => {
		setLoading(false);
		setError(false);
	};

	return (
		<Modal visible={visible} animationType='slide' onRequestClose={onClose}>
			<StatusBar barStyle='light-content' backgroundColor={colors.Primary} />
			<View style={styles.container}>
				{/* Header */}
				<View style={[styles.header, { backgroundColor: colors.Primary }]}>
					<TouchableOpacity onPress={onClose} style={styles.headerButton} hitSlop={styles.hitSlop}>
						<Ionicons name='arrow-back' size={24} color='white' />
					</TouchableOpacity>

					<View style={styles.headerTitle}>
						<Text style={styles.titleText} numberOfLines={1}>
							{fileName}
						</Text>
					</View>

					<TouchableOpacity
						onPress={handleShare}
						style={styles.headerButton}
						hitSlop={styles.hitSlop}
					>
						<Ionicons name='share-outline' size={24} color='white' />
					</TouchableOpacity>
				</View>

				{/* Content */}
				<View style={styles.content}>
					{loading && !error && (
						<View style={styles.loadingContainer}>
							<ActivityIndicator size='large' color={colors.Primary} />
							<Text style={[styles.loadingText, { color: colors.Black }]}>Loading document...</Text>
						</View>
					)}

					{error && (
						<View style={styles.errorContainer}>
							<Ionicons name='alert-circle-outline' size={64} color={colors.Gray} />
							<Text style={[styles.errorTitle, { color: colors.Black }]}>Cannot Display File</Text>
							<Text style={[styles.errorMessage, { color: colors.Gray }]}>
								Unable to load this file in the viewer. The file might be too large or in an
								unsupported format.
							</Text>
							<TouchableOpacity
								style={[styles.retryButton, { backgroundColor: colors.Primary }]}
								onPress={() => {
									setError(false);
									setLoading(true);
								}}
							>
								<Text style={styles.retryButtonText}>Retry</Text>
							</TouchableOpacity>
						</View>
					)}

					{!error && (
						<WebView
							source={{ uri: getViewerUrl() }}
							style={styles.webview}
							onLoad={handleLoad}
							onError={handleError}
							onHttpError={handleError}
							startInLoadingState={true}
							scalesPageToFit={true}
							javaScriptEnabled={true}
							domStorageEnabled={true}
							allowFileAccess={true}
							originWhitelist={['*']}
							mixedContentMode='always'
							cacheEnabled={true}
							renderLoading={() => (
								<View style={styles.loadingContainer}>
									<ActivityIndicator size='large' color={colors.Primary} />
								</View>
							)}
						/>
					)}
				</View>
			</View>
		</Modal>
	);
};

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#ffffff'
	},
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		paddingHorizontal: 16,
		paddingTop: Platform.OS === 'ios' ? 50 : 20,
		paddingBottom: 16,
		elevation: 4,
		shadowColor: '#000',
		shadowOffset: {
			width: 0,
			height: 2
		},
		shadowOpacity: 0.1,
		shadowRadius: 4
	},
	headerButton: {
		padding: 8,
		borderRadius: 20,
		justifyContent: 'center',
		alignItems: 'center'
	},
	hitSlop: {
		top: 10,
		bottom: 10,
		left: 10,
		right: 10
	},
	headerTitle: {
		flex: 1,
		marginHorizontal: 12,
		justifyContent: 'center'
	},
	titleText: {
		color: 'white',
		fontSize: 16,
		fontWeight: '600'
	},
	subtitleText: {
		color: 'rgba(255, 255, 255, 0.8)',
		fontSize: 12,
		marginTop: 2
	},
	content: {
		flex: 1
	},
	webview: {
		flex: 1,
		backgroundColor: '#ffffff'
	},
	loadingContainer: {
		position: 'absolute',
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: '#ffffff',
		zIndex: 10
	},
	loadingText: {
		marginTop: 16,
		fontSize: 14
	},
	errorContainer: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		padding: 32
	},
	errorTitle: {
		fontSize: 18,
		fontWeight: '600',
		marginTop: 16,
		marginBottom: 8
	},
	errorMessage: {
		fontSize: 14,
		textAlign: 'center',
		lineHeight: 20,
		marginBottom: 24
	},
	retryButton: {
		paddingVertical: 12,
		paddingHorizontal: 32,
		borderRadius: 24,
		minWidth: 120
	},
	retryButtonText: {
		color: 'white',
		fontSize: 16,
		fontWeight: '600',
		textAlign: 'center'
	}
});

export default DocumentViewer;
