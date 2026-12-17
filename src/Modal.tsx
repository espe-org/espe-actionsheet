import React, { useEffect, useRef, useState } from 'react'
import {
  Animated,
  Easing,
  Modal as NativeModal,
  Pressable,
  type StyleProp,
  StyleSheet,
  useWindowDimensions,
  type ViewStyle,
} from 'react-native'

interface IModalProps {
  animation?: 'slide' | 'zoom'
  backdropColor?: string
  backdropOpacity?: number
  children?: React.ReactNode
  isVisible: boolean
  onBackButtonPress?: () => void
  onBackdropPress?: () => void
  // Только iOS: UIKit закончил закрывать окно, можно показывать следующее
  onDismiss?: () => void
  // Срабатывает, когда окно уже убрано с экрана, а не в начале закрытия
  onModalHide?: () => void
  style?: StyleProp<ViewStyle>
  useNativeDriver?: boolean
}

const DURATION = 300
const EASING = Easing.bezier(0.25, 0.1, 0.25, 1)

/**
 * Окно поверх экрана с затемнением: выезжает снизу или увеличивается.
 * Встроенный Modal исчезает сразу, поэтому скрываем его только после
 * анимации закрытия.
 */
const Modal: React.FC<IModalProps> = ({
  animation = 'slide',
  backdropColor = 'black',
  backdropOpacity = 0.7,
  children,
  isVisible,
  onBackButtonPress,
  onBackdropPress,
  onDismiss,
  onModalHide,
  style,
  useNativeDriver = false,
}) => {
  const { height } = useWindowDimensions()
  const [shown, setShown] = useState(!!isVisible)
  const progress = useRef(new Animated.Value(0)).current
  const wasShown = useRef(false)

  if (isVisible && !shown) {
    setShown(true)
  }

  useEffect(() => {
    if (!shown) return undefined
    const timing = Animated.timing(progress, {
      duration: DURATION,
      easing: EASING,
      toValue: isVisible ? 1 : 0,
      useNativeDriver,
    })
    timing.start(({ finished }) => {
      if (finished && !isVisible) setShown(false)
    })
    return () => timing.stop()
  }, [isVisible, shown])

  useEffect(() => {
    if (wasShown.current && !shown) onModalHide?.()
    wasShown.current = shown
  }, [shown])

  const contentAnimation =
    animation === 'zoom'
      ? {
          opacity: progress.interpolate({
            inputRange: [0, 0.5, 1],
            outputRange: [0, 1, 1],
          }),
          transform: [
            {
              scale: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [0.3, 1],
              }),
            },
          ],
        }
      : {
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [height, 0],
              }),
            },
          ],
        }

  return (
    <NativeModal
      animationType='none'
      onDismiss={onDismiss}
      onRequestClose={onBackButtonPress}
      supportedOrientations={['portrait', 'landscape']}
      transparent
      visible={shown}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: backdropColor,
            opacity: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [0, backdropOpacity],
            }),
          },
        ]}
      >
        <Pressable
          accessible={false}
          onPress={onBackdropPress}
          style={StyleSheet.absoluteFill}
          testID='modalBackdrop'
        />
      </Animated.View>
      <Animated.View
        pointerEvents='box-none'
        style={[styles.content, style, contentAnimation]}
      >
        {children}
      </Animated.View>
    </NativeModal>
  )
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    justifyContent: 'center',
  },
})

export default Modal
