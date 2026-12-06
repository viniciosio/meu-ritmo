import { Capacitor } from '@capacitor/core'

/** True inside the Android/iOS app (Capacitor), false in a browser. */
export const isNativeApp = (): boolean => Capacitor.isNativePlatform()
export const platformName = (): 'android' | 'ios' | 'web' => Capacitor.getPlatform() as 'android' | 'ios' | 'web'
