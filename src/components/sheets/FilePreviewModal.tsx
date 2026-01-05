import React, { useState, useRef, useEffect } from 'react';
import {
	Modal,
	View,
	TouchableOpacity,
	Text,
	StyleSheet,
	TextInput,
	KeyboardAvoidingView,
	Platform,
	FlatList,
	Dimensions,
	StatusBar,
	SafeAreaView,
	Alert,
	Image
} from 'react-native';
import { FileResult } from '@src/hooks/useFile';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { images } from '@src/assets/images';

const { width: screenWidth } = Dimensions.get('window');

type FilePreviewModalProps = {
	visible: boolean;
	files: FileResult[];
	onClose: () => void;
	onSend?: (files: FileResult[], caption: string) => void;
	onAddMore?: () => void;
	onRemove?: (index: number) => void;
};

export const FilePreviewModal: React.FC<FilePreviewModalProps> = ({
	visible,
	files,
	onClose,
	onSend,
	onAddMore,
	onRemove
}) => {
	const [caption, setCaption] = useState('');
	const [currentIndex, setCurrentIndex] = useState(0);
	const flatListRef = useRef<FlatList>(null);
	const thumbnailListRef = useRef<FlatList>(null);
	const isScrollingRef = useRef(false);
	const isManualScrollRef = useRef(false);

	// Reset current index only when modal first opens
	useEffect(() => {
		if (visible && files.length > 0) {
			setCurrentIndex(0);
			isScrollingRef.current = false;
			isManualScrollRef.current = false;
		}
	}, [visible]);

	// Reset current index if it's out of bounds after deletion
	useEffect(() => {
		if (currentIndex >= files.length && files.length > 0) {
			setCurrentIndex(files.length - 1);
		}
	}, [files.length, currentIndex]);

	if (!files || files.length === 0) return null;

	const getFileTypeIcon = (fileName: string) => {
		const extension = fileName.split('.').pop()?.toLowerCase();

		switch (extension) {
			case 'pdf':
				return images.pdf;
			case 'doc':
			case 'docx':
				return images.doc;
			case 'xls':
			case 'xlsx':
				return images.xls;
			case 'ppt':
				return images.ppt;
			case 'pptx':
				return images.pptx;
			case 'mp3':
			case 'wav':
			case 'm4a':
			case 'aac':
			case 'ogg':
			case 'flac':
			case 'wma':
				return null; // Will use icon instead
			default:
				return images.doc; // Default to doc icon for unknown types
		}
	};

	const isAudioFile = (fileName: string) => {
		const extension = fileName.split('.').pop()?.toLowerCase();
		return ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'flac', 'wma'].includes(extension || '');
	};

	const formatFileSize = (bytes: number) => {
		if (bytes === 0) return '0 Bytes';

		const k = 1024;
		const sizes = ['Bytes', 'KB', 'MB', 'GB'];
		const i = Math.floor(Math.log(bytes) / Math.log(k));

		return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
	};

	const handleDeleteAtIndex = (index: number) => {
		if (files.length === 1) {
			// If only one item, close modal
			onClose();
			return;
		}

		Alert.alert('Remove File', 'Are you sure you want to remove this file?', [
			{ text: 'Cancel', style: 'cancel' },
			{
				text: 'Remove',
				style: 'destructive',
				onPress: () => {
					if (onRemove) {
						// Calculate new index before deletion
						let newIndex = currentIndex;

						if (index === currentIndex) {
							// Deleting current item
							if (currentIndex >= files.length - 1) {
								// If deleting last item, go to previous
								newIndex = Math.max(0, currentIndex - 1);
							}
							// If deleting current but not last, stay at same index (next item will slide in)
						} else if (index < currentIndex) {
							// Deleting item before current, adjust index
							newIndex = Math.max(0, currentIndex - 1);
						}

						// Ensure newIndex is within bounds
						newIndex = Math.min(newIndex, files.length - 2); // -2 because we're about to remove one item

						// Remove the item first
						onRemove(index);

						// Update index after removal with a small delay to ensure data is updated
						setTimeout(() => {
							setCurrentIndex(newIndex);

							// Scroll to the new position
							setTimeout(() => {
								try {
									flatListRef.current?.scrollToIndex({
										index: newIndex,
										animated: true
									});
								} catch {
									flatListRef.current?.scrollToOffset({
										offset: newIndex * screenWidth,
										animated: true
									});
								}
							}, 100);
						}, 50);
					}
				}
			}
		]);
	};

	const handleSend = () => {
		if (onSend) {
			onSend(files, caption);
			setCaption(''); 
		}
	};

	const renderItem = ({ item, index }: { item: FileResult; index: number }) => {
		const fileIcon = getFileTypeIcon(item.name);
		const isAudio = isAudioFile(item.name);

		return (
			<View style={styles.fileWrapper}>
				<View style={styles.fileOuterContainer}>
					<View style={styles.fileContainer}>
						<View style={styles.fileIconContainer}>
							{isAudio ? (
								<View style={styles.audioIconContainer}>
									<Ionicons name='musical-notes' size={80} color='#25D366' />
								</View>
							) : (
								<Image source={fileIcon} style={styles.fileIcon} resizeMode="contain" />
							)}
						</View>

						<View style={styles.fileInfo}>
							<Text style={styles.fileName} numberOfLines={2}>
								{item.name}
							</Text>
							<Text style={styles.fileSize}>{formatFileSize(item.size)}</Text>
							<Text style={styles.fileType}>{item.type}</Text>
						</View>
					</View>
				</View>
			</View>
		);
	};

	const onScroll = (event: {
		nativeEvent: { layoutMeasurement: { width: number }; contentOffset: { x: number } };
	}) => {
		if (isManualScrollRef.current) {
			// Skip auto-update during manual scroll to prevent conflicts
			return;
		}

		const slideSize = event.nativeEvent.layoutMeasurement.width;
		const index = Math.floor((event.nativeEvent.contentOffset.x + slideSize / 2) / slideSize);

		// Only update if index actually changed and is valid
		if (index !== currentIndex && index >= 0 && index < files.length && !isScrollingRef.current) {
			isScrollingRef.current = true;
			setCurrentIndex(index);

			// Auto-scroll thumbnail list to keep active thumbnail visible
			if (thumbnailListRef.current && files.length > 1) {
				setTimeout(() => {
					try {
						thumbnailListRef.current?.scrollToIndex({
							index,
							animated: true,
							viewPosition: 0.5
						});
					} catch {
						// Fallback to scrollToOffset if scrollToIndex fails
						thumbnailListRef.current?.scrollToOffset({
							offset: index * 58,
							animated: true
						});
					}
					isScrollingRef.current = false;
				}, 150);
			} else {
				isScrollingRef.current = false;
			}
		}
	};

	const renderThumbnails = () => {
		if (files.length <= 1) return null;

		const renderThumbnailItem = ({ item, index }: { item: FileResult; index: number }) => {
			const isActive = index === currentIndex;

			return (
				<TouchableOpacity
					key={index}
					style={[styles.thumbnail, isActive ? styles.activeThumbnail : styles.inactiveThumbnail]}
					onPress={() => {
						if (index !== currentIndex && !isScrollingRef.current) {
							// Set manual scroll flag to prevent onScroll conflicts
							isManualScrollRef.current = true;
							isScrollingRef.current = true;

							// Update current index immediately
							setCurrentIndex(index);

							// Scroll to the selected file
							setTimeout(() => {
								try {
									flatListRef.current?.scrollToIndex({
										index,
										animated: true
									});
								} catch {
									flatListRef.current?.scrollToOffset({
										offset: index * screenWidth,
										animated: true
									});
								}

								// Reset flags after scroll completes
								setTimeout(() => {
									isManualScrollRef.current = false;
									isScrollingRef.current = false;
								}, 500);
							}, 50);
						}
					}}
				>
					<View style={styles.thumbnailContent}>
						{isAudioFile(item.name) ? (
							<Ionicons name='musical-notes' size={24} color='#25D366' />
						) : (
							<Image source={getFileTypeIcon(item.name)} style={styles.thumbnailIcon} resizeMode="contain" />
						)}
					</View>

					{/* Overlay for active thumbnail with delete button */}
					{isActive && (
						<View style={[styles.thumbnailCenterOverlay, styles.thumbnailActiveOverlay]}>
							<TouchableOpacity
								style={styles.thumbnailDeleteButton}
								onPress={(e) => {
									e.stopPropagation();
									handleDeleteAtIndex(index);
								}}
							>
								<Ionicons name='trash-outline' size={18} color='#fff' />
							</TouchableOpacity>
						</View>
					)}
				</TouchableOpacity>
			);
		};

		return (
			<View style={[styles.thumbnailContainer]}>
				<FlatList
					ref={thumbnailListRef}
					data={files}
					renderItem={renderThumbnailItem}
					keyExtractor={(item, index) => `thumb_${item.uri}_${index}`}
					horizontal
					showsHorizontalScrollIndicator={false}
					contentContainerStyle={styles.thumbnailList}
					getItemLayout={(data, index) => ({
						length: 58, // 50 width + 8 margin
						offset: 58 * index,
						index
					})}
				/>
			</View>
		);
	};

	return (
		<Modal visible={visible} transparent animationType='none' statusBarTranslucent>
			<StatusBar backgroundColor='black' barStyle='light-content' />
			<SafeAreaView style={styles.fullscreenContainer}>
				{/* Header toolbar */}
				<View style={styles.header}>
					<TouchableOpacity style={styles.headerIcon} onPress={onClose}>
						<Ionicons name='close' size={24} color='#fff' />
					</TouchableOpacity>

					<View style={styles.headerTitle}>
						<Text style={styles.headerTitleText}>
							{files.length} {files.length === 1 ? 'File' : 'Files'}
						</Text>
					</View>

				
					<Text onPress={handleSend} style={{color:'white', fontSize:16, fontWeight:'500'}}>Send</Text>
						
				</View>

				{/* File Scroll */}
				<View style={styles.fileScrollContainer}>
					<FlatList
						ref={flatListRef}
						data={files}
						horizontal
						pagingEnabled
						scrollEnabled={true}
						showsHorizontalScrollIndicator={false}
						renderItem={renderItem}
						keyExtractor={(item, index) => `${item.uri}_${index}`}
						onScroll={onScroll}
						scrollEventThrottle={16}
						snapToAlignment="center"
						decelerationRate="fast"
						getItemLayout={(data, index) => ({
							length: screenWidth,
							offset: screenWidth * index,
							index
						})}
						initialScrollIndex={0}
						removeClippedSubviews={false}
						windowSize={3}
						onScrollBeginDrag={() => {
							// User started dragging - disable manual scroll flag
							isManualScrollRef.current = false;
						}}
						onMomentumScrollEnd={(event) => {
							// Scroll ended - update index based on final position
							const slideSize = event.nativeEvent.layoutMeasurement.width;
							const index = Math.round(event.nativeEvent.contentOffset.x / slideSize);
							if (index !== currentIndex && index >= 0 && index < files.length) {
								setCurrentIndex(index);
							}
							isScrollingRef.current = false;
							isManualScrollRef.current = false;
						}}
						onScrollToIndexFailed={(info) => {
							// Handle scroll to index failures gracefully
							const wait = new Promise((resolve) => setTimeout(resolve, 500));
							wait.then(() => {
								flatListRef.current?.scrollToIndex({ index: info.index, animated: true });
							});
						}}
					/>
				</View>

				{/* Bottom caption area */}
				<KeyboardAvoidingView
					behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
					style={styles.bottomContainer}
				>
					{/* Thumbnails strip */}
					{renderThumbnails()}

					{/* Caption and send area */}
					{/* <View style={styles.captionContainer}>
						<View style={styles.captionInputContainer}>
							<TouchableOpacity onPress={onAddMore} style={styles.addMoreButton}>
								<Ionicons name='document-outline' size={24} color='#8696A0' />
							</TouchableOpacity>

							<TextInput
								value={caption}
								onChangeText={setCaption}
								placeholder='Add a caption...'
								placeholderTextColor='#8696A0'
								style={styles.captionInput}
								multiline
								maxLength={1024}
							/>

							<TouchableOpacity style={styles.sendButton} onPress={handleSend}>
								<Ionicons name='send' size={20} color='#fff' />
							</TouchableOpacity>
						</View>
					</View> */}
				</KeyboardAvoidingView>
			</SafeAreaView>
		</Modal>
	);
};

const styles = StyleSheet.create({
	fullscreenContainer: {
		flex: 1,
		backgroundColor: 'black'
	},
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingHorizontal: 20,
		paddingTop: 30,
		paddingBottom: 10,
		backgroundColor: 'rgba(0,0,0,0.4)'
	},
	headerIcon: {
		width: 40,
		height: 40,
		borderRadius: 20,
		backgroundColor: 'rgba(255,255,255,0.15)',
		justifyContent: 'center',
		alignItems: 'center'
	},
	headerTitle: {
		flex: 1,
		alignItems: 'center'
	},
	headerTitleText: {
		color: '#fff',
		fontSize: 18,
		fontWeight: '600'
	},
	fileScrollContainer: {
		flex: 1,
		alignSelf: 'center',
		width: '100%',
	},
	fileWrapper: {
		width: screenWidth,
		height: '100%',
		justifyContent: 'center',
		alignItems: 'center',
		paddingVertical: 20,
		paddingHorizontal: 20,
	},
	fileOuterContainer: {
		backgroundColor: 'rgba(255,255,255,0.1)',
		borderRadius: 25,
		padding: 20,
		width: '90%',
		maxWidth: 380,
		minHeight: 400,
		alignSelf: 'center',
		justifyContent: 'center',
		shadowColor: '#000',
		shadowOffset: {
			width: 0,
			height: 2,
		},
		shadowOpacity: 0.25,
		shadowRadius: 3.84,
		elevation: 5,
	},
	fileContainer: {
		backgroundColor: 'rgba(255,255,255,0.1)',
		borderRadius: 20,
		padding: 30,
		alignItems: 'center',
		justifyContent: 'center',
		width: '100%',
	},
	fileIconContainer: {
		marginBottom: 20,
		alignItems: 'center',
		justifyContent: 'center',
	},
	fileIcon: {
		width: 100,
		height: 100,
	},
	audioIconContainer: {
		width: 100,
		height: 100,
		justifyContent: 'center',
		alignItems: 'center',
	},
	fileInfo: {
		alignItems: 'center',
		width: '100%',
	},
	fileName: {
		color: '#fff',
		fontSize: 18,
		fontWeight: '600',
		textAlign: 'center',
		marginBottom: 8
	},
	fileSize: {
		color: '#8696A0',
		fontSize: 14,
		marginBottom: 4
	},
	fileType: {
		color: '#8696A0',
		fontSize: 12,
		textTransform: 'uppercase'
	},
	thumbnailContainer: {
		paddingHorizontal: 16,
		paddingVertical: 12,
		backgroundColor: 'rgba(0,0,0,0.5)',
		alignSelf: 'center',
		width: '100%',
		minHeight: 70,
	},
	thumbnailList: {
		alignItems: 'center',
		paddingHorizontal: 10
	},
	thumbnail: {
		width: 50,
		height: 50,
		marginHorizontal: 4,
		borderRadius: 8,
		overflow: 'hidden',
		position: 'relative',
		backgroundColor: 'rgba(255,255,255,0.1)',
	},
	activeThumbnail: {
		borderWidth: 2,
		borderColor: '#25D366',
	
	},
	inactiveThumbnail: {
		borderWidth: 1,
		borderColor: 'rgba(255,255,255,0.3)'
	},
	thumbnailContent: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center'
	},
	thumbnailIcon: {
		width: 24,
		height: 24,
	},
	thumbnailCenterOverlay: {
		position: 'absolute',
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		justifyContent: 'center',
		alignItems: 'center',
	},
	thumbnailActiveOverlay: {
		backgroundColor: 'rgba(0,0,0,0.4)'
	},
	thumbnailDeleteButton: {
		backgroundColor: 'rgba(255,255,255,0.2)',
		borderRadius: 15,
		width: 30,
		height: 30,
		justifyContent: 'center',
		alignItems: 'center',
		marginBottom: 4
	},
	bottomContainer: {
		backgroundColor: 'rgba(0,0,0,0.9)'
	},
	captionContainer: {
		paddingHorizontal: 16,
		paddingVertical: 12,
		paddingBottom: Platform.OS === 'ios' ? 24 : 16
	},
	captionInputContainer: {
		flexDirection: 'row',
		alignItems: 'flex-end',
		backgroundColor: '#2A2F32',
		borderRadius: 25,
		paddingHorizontal: 12,
		paddingVertical: 8,
		minHeight: 50
	},
	addMoreButton: {
		padding: 8,
		marginRight: 8
	},
	captionInput: {
		flex: 1,
		color: '#fff',
		fontSize: 16,
		maxHeight: 100,
		paddingVertical: 8,
		paddingHorizontal: 4
	},
	sendButton: {
		backgroundColor: '#00A884',
		width: 36,
		height: 36,
		borderRadius: 18,
		justifyContent: 'center',
		alignItems: 'center',
		marginLeft: 8
	}
});
