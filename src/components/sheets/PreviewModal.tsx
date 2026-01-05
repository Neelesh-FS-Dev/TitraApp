import React, { useState, useRef, useEffect } from 'react';
import {
	Modal,
	View,
	Image,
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
	PanResponder
} from 'react-native';
import Video, { VideoRef } from 'react-native-video';
import { MediaType } from '@src/hooks/useImage';
import Ionicons from 'react-native-vector-icons/Ionicons';
import * as ImageZoomLib from '@likashefqet/react-native-image-zoom';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

const ImageZoom = ImageZoomLib.ImageZoom;

const { width: screenWidth } = Dimensions.get('window');

type TextOverlay = {
	id: string;
	text: string;
	x: number;
	y: number;
	color: string;
	fontSize: number;
	backgroundColor?: string;
};

type EditingMode = 'none' | 'text' | 'crop' | 'draw';

type PreviewModalProps = {
	visible: boolean;
	data: MediaType[];
	onClose: () => void;
	onSend?: (data: MediaType[], caption: string) => void;
	onAddMore?: () => void;
	onRemove?: (index: number) => void;
};

export const PreviewModal: React.FC<PreviewModalProps> = ({
	visible,
	data,
	onClose,
	onSend,
	onAddMore,
	onRemove
}) => {
	const [caption, setCaption] = useState('');
	const [currentIndex, setCurrentIndex] = useState(0);
	const [editingMode, setEditingMode] = useState<EditingMode>('none');
	const [textOverlays, setTextOverlays] = useState<{ [key: number]: TextOverlay[] }>({});
	const [isTextInputVisible, setIsTextInputVisible] = useState(false);
	const [textInput, setTextInput] = useState('');
	const [selectedTextColor, setSelectedTextColor] = useState('#FFFFFF');
	const [textPosition, setTextPosition] = useState({ x: 0, y: 0 });
	const flatListRef = useRef<FlatList>(null);
	const thumbnailListRef = useRef<FlatList>(null);
	const isScrollingRef = useRef(false);
	const isManualScrollRef = useRef(false);

	// Video playback state
	const [isVideoPlaying, setIsVideoPlaying] = useState<{ [key: number]: boolean }>({});
	const [videoCurrentTime, setVideoCurrentTime] = useState<{ [key: number]: number }>({});
	const [videoDuration, setVideoDuration] = useState<{ [key: number]: number }>({});
	const videoRefs = useRef<{ [key: number]: VideoRef | null }>({});
	
	// Image zoom state - track if user is actively zooming/panning
	const [isImageZooming, setIsImageZooming] = useState(false);

	// Reset current index only when modal first opens
	useEffect(() => {
		if (visible && data.length > 0) {
			setCurrentIndex(0);
			isScrollingRef.current = false;
			isManualScrollRef.current = false;
			// Reset video states
			setIsVideoPlaying({});
			setVideoCurrentTime({});
			setVideoDuration({});
		}
	}, [visible]);

	// Pause all videos when modal closes
	useEffect(() => {
		if (!visible) {
			// Pause all videos
			Object.values(videoRefs.current).forEach((ref) => {
				if (ref) {
					ref.seek(0);
				}
			});
			setIsVideoPlaying({});
		}
	}, [visible]);

	// Reset current index if it's out of bounds after deletion
	useEffect(() => {
		if (currentIndex >= data.length && data.length > 0) {
			setCurrentIndex(data.length - 1);
		}
	}, [data.length, currentIndex]);

	// Pause videos when switching between media items
	useEffect(() => {
		// Pause all videos except the current one
		Object.keys(videoRefs.current).forEach((key) => {
			const videoIndex = parseInt(key);
			if (videoIndex !== currentIndex && videoRefs.current[videoIndex]) {
				setIsVideoPlaying((prev) => ({
					...prev,
					[videoIndex]: false
				}));
			}
		});
	}, [currentIndex]);

	if (!data || data.length === 0) return null;

	// Video control functions
	const toggleVideoPlayback = (index: number) => {
		const isPlaying = isVideoPlaying[index] || false;
		setIsVideoPlaying((prev) => ({
			...prev,
			[index]: !isPlaying
		}));
	};

	const handleVideoLoad = (index: number, data: { duration: number }) => {
		setVideoDuration((prev) => ({
			...prev,
			[index]: data.duration
		}));
	};

	const handleVideoProgress = (index: number, data: { currentTime: number }) => {
		setVideoCurrentTime((prev) => ({
			...prev,
			[index]: data.currentTime
		}));
	};

	const handleVideoEnd = (index: number) => {
		setIsVideoPlaying((prev) => ({
			...prev,
			[index]: false
		}));
		setVideoCurrentTime((prev) => ({
			...prev,
			[index]: 0
		}));
		// Seek to beginning
		if (videoRefs.current[index]) {
			videoRefs.current[index]?.seek(0);
		}
	};

	const formatTime = (seconds: number) => {
		const mins = Math.floor(seconds / 60);
		const secs = Math.floor(seconds % 60);
		return `${mins}:${secs.toString().padStart(2, '0')}`;
	};

	const handleAddText = (x: number, y: number) => {
		if (editingMode === 'text') {
			setTextPosition({ x, y });
			setTextInput('');
			setIsTextInputVisible(true);
		}
	};

	const handleSaveText = () => {
		if (textInput.trim()) {
			const newOverlay: TextOverlay = {
				id: Date.now().toString(),
				text: textInput,
				x: textPosition.x,
				y: textPosition.y,
				color: selectedTextColor,
				fontSize: 24,
				backgroundColor: selectedTextColor === '#FFFFFF' ? 'rgba(0,0,0,0.5)' : undefined
			};

			setTextOverlays((prev) => ({
				...prev,
				[currentIndex]: [...(prev[currentIndex] || []), newOverlay]
			}));

			setTextInput('');
			setIsTextInputVisible(false);
		}
	};

	const handleDeleteTextOverlay = (overlayId: string) => {
		setTextOverlays((prev) => ({
			...prev,
			[currentIndex]: (prev[currentIndex] || []).filter((overlay) => overlay.id !== overlayId)
		}));
	};

	const handleMoveTextOverlay = (overlayId: string, x: number, y: number) => {
		setTextOverlays((prev) => ({
			...prev,
			[currentIndex]: (prev[currentIndex] || []).map((overlay) =>
				overlay.id === overlayId ? { ...overlay, x, y } : overlay
			)
		}));
	};

	const handleDeleteAtIndex = (index: number) => {
		if (data.length === 1) {
			// If only one item, close modal
			onClose();
			return;
		}

		// Immediately delete without confirmation
		if (onRemove) {
			// Calculate new index before deletion
			let newIndex = currentIndex;

			if (index === currentIndex) {
				// Deleting current item
				if (currentIndex >= data.length - 1) {
					// If deleting last item, go to previous
					newIndex = Math.max(0, currentIndex - 1);
				}
				// If deleting current but not last, stay at same index (next item will slide in)
			} else if (index < currentIndex) {
				// Deleting item before current, adjust index
				newIndex = Math.max(0, currentIndex - 1);
			}

			// Ensure newIndex is within bounds
			newIndex = Math.min(newIndex, data.length - 2); // -2 because we're about to remove one item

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
	};

	const handleSend = () => {
		if (onSend) {
			onSend(data, caption);
			setCaption(''); // Clear caption after sending
		}
	};

	const renderDraggableText = (overlay: TextOverlay) => {
		const panResponder = PanResponder.create({
			onMoveShouldSetPanResponder: () => editingMode === 'text',
			onPanResponderMove: (event, gestureState) => {
				const newX = Math.max(0, Math.min(screenWidth - 100, overlay.x + gestureState.dx));
				const newY = Math.max(0, Math.min(400, overlay.y + gestureState.dy));
				handleMoveTextOverlay(overlay.id, newX, newY);
			},
			onPanResponderRelease: () => {
				// Optional: Add snap to grid or bounds checking
			}
		});

		return (
			<View
				key={overlay.id}
				{...panResponder.panHandlers}
				style={[
					styles.textOverlay,
					{
						left: overlay.x,
						top: overlay.y,
						backgroundColor: overlay.backgroundColor
					}
				]}
			>
				<Text
					style={[
						styles.overlayText,
						{
							color: overlay.color,
							fontSize: overlay.fontSize
						}
					]}
				>
					{overlay.text}
				</Text>
				{editingMode === 'text' && (
					<TouchableOpacity
						style={styles.deleteOverlayButton}
						onPress={() => handleDeleteTextOverlay(overlay.id)}
					>
						<Ionicons name='close-circle' size={20} color='#ff4444' />
					</TouchableOpacity>
				)}
			</View>
		);
	};

	const renderItem = ({ item, index }: { item: MediaType; index: number }) => {
		const isVideo = item.type.startsWith('video');
		const currentOverlays = textOverlays[index] || [];

		return (
			<View style={styles.mediaWrapper}>
				{isVideo ? (
					<View style={styles.videoContainer}>
						<Video
							ref={(ref) => {
								videoRefs.current[index] = ref;
							}}
							source={{ uri: item.uri }}
							style={styles.media}
							resizeMode='contain'
							paused={!isVideoPlaying[index]}
							repeat={false}
							onLoad={(data) => handleVideoLoad(index, data)}
							onProgress={(data) => handleVideoProgress(index, data)}
							onEnd={() => handleVideoEnd(index)}
							onError={(error) => console.log('Video error:', error)}
							controls={false}
							playInBackground={false}
							playWhenInactive={false}
							ignoreSilentSwitch='ignore'
							mixWithOthers='mix'
						/>
						<TouchableOpacity
							style={styles.videoOverlay}
							onPress={() => toggleVideoPlayback(index)}
							activeOpacity={0.8}
						>
							{!isVideoPlaying[index] && (
								<View style={styles.playButton}>
									<Ionicons name='play' size={50} color='rgba(255,255,255,0.9)' />
								</View>
							)}
						</TouchableOpacity>
						<View style={styles.videoDurationContainer}>
							<Text style={styles.videoDuration}>
								{formatTime(videoCurrentTime[index] || 0)} /{' '}
								{formatTime(videoDuration[index] || item.duration || 0)}
							</Text>
						</View>
						{/* Video progress bar */}
						{videoDuration[index] && (
							<View style={styles.videoProgressContainer}>
								<View
									style={[
										styles.videoProgressBar,
										{
											width: `${((videoCurrentTime[index] || 0) / videoDuration[index]) * 100}%`
										}
									]}
								/>
							</View>
						)}
					</View>
				) : (
					<ImageZoom
						uri={item.uri}
						minScale={1}
						maxScale={5}
						doubleTapScale={3}
						isPanEnabled
						isPinchEnabled
						isDoubleTapEnabled
						onInteractionStart={() => {
							setIsImageZooming(true);
						}}
						onInteractionEnd={() => {
							setIsImageZooming(false);
						}}
						style={styles.media}
						resizeMode='contain'
					/>
				)}

				{/* Text Overlays */}
				{currentOverlays.map((overlay: TextOverlay) => renderDraggableText(overlay))}

				{/* Text mode indicator */}
				{editingMode === 'text' && (
					<View style={styles.textModeIndicator}>
						<Text style={styles.textModeText}>Tap to add text</Text>
						<TouchableOpacity
							style={styles.exitTextModeButton}
							onPress={() => setEditingMode('none')}
						>
							<Ionicons name='close' size={20} color='#fff' />
						</TouchableOpacity>
					</View>
				)}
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
		if (index !== currentIndex && index >= 0 && index < data.length && !isScrollingRef.current) {
			isScrollingRef.current = true;
			setCurrentIndex(index);

			// Auto-scroll thumbnail list to keep active thumbnail visible
			if (thumbnailListRef.current && data.length > 1) {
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
		if (data.length <= 1) return null;

		const renderThumbnailItem = ({ item, index }: { item: MediaType; index: number }) => {
			const isActive = index === currentIndex;
			const isVideo = item.type.startsWith('video');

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

							// Scroll to the selected image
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
					<Image source={{ uri: item.uri }} style={styles.thumbnailImage} resizeMode='cover' />

					{/* Overlay only when active (for delete) or when video and inactive (for play icon) */}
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

					{/* Video play icon for inactive video thumbnails */}
					{isVideo && !isActive && (
						<View style={[styles.thumbnailCenterOverlay, styles.thumbnailVideoOnlyOverlay]}>
							<View style={styles.thumbnailVideoIcon}>
								<Ionicons name='play' size={10} color='#fff' />
							</View>
						</View>
					)}
				</TouchableOpacity>
			);
		};

		return (
			<View style={styles.thumbnailContainer}>
				<FlatList
					ref={thumbnailListRef}
					data={data}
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
			<GestureHandlerRootView style={{ flex: 1 }}>
				<StatusBar backgroundColor='black' barStyle='light-content' />
				<SafeAreaView style={styles.fullscreenContainer}>
				{/* Header toolbar */}
				<View style={styles.header}>
					<TouchableOpacity style={styles.headerIcon} onPress={onClose}>
						<Ionicons name='close' size={24} color='#fff' />
					</TouchableOpacity>

					{/* <View style={styles.headerIconsRight}>
						<TouchableOpacity style={styles.headerIcon}>
							<Text style={styles.hdText}>HD</Text>
						</TouchableOpacity>
						<TouchableOpacity style={styles.headerIcon}>
							<Ionicons name='crop' size={20} color='#fff' />
						</TouchableOpacity>
						<TouchableOpacity style={styles.headerIcon}>
							<Ionicons name='copy-outline' size={20} color='#fff' />
						</TouchableOpacity>
						<TouchableOpacity
							style={[styles.headerIcon, editingMode === 'text' && styles.activeHeaderIcon]}
							onPress={handleTextModeToggle}
						>
							<Ionicons
								name='text-outline'
								size={20}
								color={editingMode === 'text' ? '#25D366' : '#fff'}
							/>
						</TouchableOpacity>
						<TouchableOpacity style={styles.headerIcon}>
							<Ionicons name='create-outline' size={20} color='#fff' />
						</TouchableOpacity>
					</View> */}
				</View>

				{/* Media Scroll */}
				<View style={styles.mediaContainer}>
					<FlatList
						ref={flatListRef}
						data={data}
						horizontal
						pagingEnabled
						scrollEnabled={!isImageZooming}
						showsHorizontalScrollIndicator={false}
						renderItem={renderItem}
						keyExtractor={(item, index) => `${item.uri}_${index}`}
						onScroll={onScroll}
						scrollEventThrottle={16}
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
							if (index !== currentIndex && index >= 0 && index < data.length) {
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
					<View style={styles.captionContainer}>
						<View style={styles.captionInputContainer}>
							<TouchableOpacity onPress={onAddMore} style={styles.addMoreButton}>
								<Ionicons name='image-outline' size={24} color='#8696A0' />
							</TouchableOpacity>

							{/* <TextInput
								value={caption}
								onChangeText={setCaption}
								placeholder='Add a caption...'
								placeholderTextColor='#8696A0'
								style={styles.captionInput}
								multiline
								maxLength={1024}
							/> */}

							<TouchableOpacity style={styles.sendButton} onPress={handleSend}>
								<Ionicons name='send' size={20} color='#fff' />
							</TouchableOpacity>
						</View>
					</View>
				</KeyboardAvoidingView>
			</SafeAreaView>
			</GestureHandlerRootView>

			{/* Text Input Modal */}
			<Modal visible={isTextInputVisible} transparent animationType='fade'>
				<View style={styles.textInputModalContainer}>
					<View style={styles.textInputModal}>
						<Text style={styles.textInputTitle}>Add Text</Text>

						<TextInput
							style={styles.textInput}
							value={textInput}
							onChangeText={setTextInput}
							placeholder='Enter text...'
							placeholderTextColor='#8696A0'
							multiline
							autoFocus
						/>

						{/* Color Picker */}
						<View style={styles.colorPicker}>
							<Text style={styles.colorPickerTitle}>Text Color:</Text>
							<View style={styles.colorOptions}>
								{[
									'#FFFFFF',
									'#000000',
									'#FF0000',
									'#00FF00',
									'#0000FF',
									'#FFFF00',
									'#FF00FF',
									'#00FFFF'
								].map((color) => (
									<TouchableOpacity
										key={color}
										style={[
											styles.colorOption,
											{ backgroundColor: color },
											selectedTextColor === color && styles.selectedColorOption
										]}
										onPress={() => setSelectedTextColor(color)}
									/>
								))}
							</View>
						</View>

						<View style={styles.textInputButtons}>
							<TouchableOpacity
								style={[styles.textInputButton, styles.cancelButton]}
								onPress={() => {
									setIsTextInputVisible(false);
									setTextInput('');
								}}
							>
								<Text style={styles.cancelButtonText}>Cancel</Text>
							</TouchableOpacity>

							<TouchableOpacity
								style={[styles.textInputButton, styles.saveButton]}
								onPress={handleSaveText}
							>
								<Text style={styles.saveButtonText}>Add</Text>
							</TouchableOpacity>
						</View>
					</View>
				</View>
			</Modal>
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
		alignItems: 'center',
		marginLeft: 8
	},
	mediaContainer: {
		flex: 1,
		justifyContent: 'center'
	},
	mediaWrapper: {
		width: screenWidth,
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		paddingVertical: 20
	},
	media: {
		width: '100%',
		height: '100%'
	},
	videoContainer: {
		width: '100%',
		height: '100%',
		position: 'relative'
	},
	videoOverlay: {
		position: 'absolute',
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		justifyContent: 'center',
		alignItems: 'center'
	},
	playButton: {
		backgroundColor: 'rgba(0,0,0,0.5)',
		borderRadius: 100,
		padding: 20
	},
	videoDurationContainer: {
		position: 'absolute',
		bottom: 10,
		right: 10,
		backgroundColor: 'rgba(0,0,0,0.7)',
		paddingHorizontal: 8,
		paddingVertical: 4,
		borderRadius: 4
	},
	videoDuration: {
		color: '#fff',
		fontSize: 12,
		fontWeight: '500'
	},
	videoProgressContainer: {
		position: 'absolute',
		bottom: 0,
		left: 0,
		right: 0,
		height: 3,
		backgroundColor: 'rgba(255,255,255,0.3)'
	},
	videoProgressBar: {
		height: '100%',
		backgroundColor: '#25D366'
	},
	thumbnailContainer: {
		paddingHorizontal: 16,
		paddingVertical: 8,
		backgroundColor: 'rgba(0,0,0,0.3)'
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
		position: 'relative'
	},
	activeThumbnail: {
		borderWidth: 2,
		borderColor: '#25D366'
	},
	inactiveThumbnail: {
		borderWidth: 1,
		borderColor: 'rgba(255,255,255,0.3)'
	},
	thumbnailImage: {
		width: '100%',
		height: '100%'
	},
	thumbnailCenterOverlay: {
		position: 'absolute',
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		justifyContent: 'center',
		alignItems: 'center'
	},
	thumbnailActiveOverlay: {
		backgroundColor: 'rgba(0,0,0,0.4)'
	},
	thumbnailVideoOnlyOverlay: {
		backgroundColor: 'rgba(0,0,0,0.2)'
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
	thumbnailVideoIcon: {
		backgroundColor: 'rgba(0,0,0,0.6)',
		borderRadius: 6,
		width: 14,
		height: 14,
		justifyContent: 'center',
		alignItems: 'center',
		marginTop: 2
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
		// backgroundColor: '#2A2F32',
		justifyContent: 'space-between',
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
	},
	// Text Overlay Styles
	textOverlay: {
		position: 'absolute',
		padding: 8,
		borderRadius: 8,
		minWidth: 50,
		minHeight: 30,
		justifyContent: 'center',
		alignItems: 'center'
	},
	overlayText: {
		fontWeight: 'bold',
		textAlign: 'center',
		textShadowColor: 'rgba(0, 0, 0, 0.5)',
		textShadowOffset: { width: 1, height: 1 },
		textShadowRadius: 2
	},
	deleteOverlayButton: {
		position: 'absolute',
		top: -8,
		right: -8,
		backgroundColor: 'rgba(0,0,0,0.7)',
		borderRadius: 10,
		width: 20,
		height: 20,
		justifyContent: 'center',
		alignItems: 'center'
	},
	textModeIndicator: {
		position: 'absolute',
		top: 20,
		left: 20,
		right: 20,
		backgroundColor: 'rgba(0,0,0,0.7)',
		padding: 12,
		borderRadius: 8,
		alignItems: 'center',
		flexDirection: 'row',
		justifyContent: 'space-between'
	},
	textModeText: {
		color: '#fff',
		fontSize: 16,
		fontWeight: '500',
		flex: 1,
		textAlign: 'center'
	},
	exitTextModeButton: {
		backgroundColor: 'rgba(255,255,255,0.2)',
		borderRadius: 15,
		width: 30,
		height: 30,
		justifyContent: 'center',
		alignItems: 'center'
	},
	// Text Input Modal Styles
	textInputModalContainer: {
		flex: 1,
		backgroundColor: 'rgba(0,0,0,0.8)',
		justifyContent: 'center',
		alignItems: 'center',
		padding: 20
	},
	textInputModal: {
		backgroundColor: '#2A2F32',
		borderRadius: 12,
		padding: 20,
		width: '100%',
		maxWidth: 350
	},
	textInputTitle: {
		color: '#fff',
		fontSize: 18,
		fontWeight: 'bold',
		marginBottom: 16,
		textAlign: 'center'
	},
	textInput: {
		backgroundColor: '#1E2428',
		color: '#fff',
		padding: 12,
		borderRadius: 8,
		fontSize: 16,
		minHeight: 80,
		textAlignVertical: 'top',
		marginBottom: 16
	},
	colorPicker: {
		marginBottom: 20
	},
	colorPickerTitle: {
		color: '#fff',
		fontSize: 16,
		fontWeight: '500',
		marginBottom: 12
	},
	colorOptions: {
		flexDirection: 'row',
		flexWrap: 'wrap',
		justifyContent: 'space-between'
	},
	colorOption: {
		width: 32,
		height: 32,
		borderRadius: 16,
		marginBottom: 8,
		borderWidth: 2,
		borderColor: 'transparent'
	},
	selectedColorOption: {
		borderColor: '#25D366',
		borderWidth: 3
	},
	textInputButtons: {
		flexDirection: 'row',
		justifyContent: 'space-between'
	},
	textInputButton: {
		flex: 1,
		padding: 12,
		borderRadius: 8,
		alignItems: 'center',
		marginHorizontal: 4
	},
	cancelButton: {
		backgroundColor: '#404040'
	},
	saveButton: {
		backgroundColor: '#25D366'
	},
	cancelButtonText: {
		color: '#fff',
		fontSize: 16,
		fontWeight: '500'
	},
	saveButtonText: {
		color: '#fff',
		fontSize: 16,
		fontWeight: '600'
	}
});
