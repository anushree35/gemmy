import type { ReactNode } from 'react';
import { ScrollView, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { C, MaxWidth } from '@/lib/theme';

export const TAB_BAR_HEIGHT = 64;

/** Full-screen dark background with content capped to phone width (so web looks right too). */
export function Page({ children }: { children: ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bgDeep, alignItems: 'center' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: MaxWidth, backgroundColor: C.bg }}>{children}</View>
    </View>
  );
}

/** A scrolling tab screen with safe-area padding and room for the tab bar. */
export function TabScroll({ children, ...rest }: { children: ReactNode } & ScrollViewProps) {
  const insets = useSafeAreaInsets();
  return (
    <Page>
      <ScrollView
        {...rest}
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + TAB_BAR_HEIGHT + 24,
          paddingHorizontal: 16,
          gap: 20,
        }}
        showsVerticalScrollIndicator={false}>
        {children}
      </ScrollView>
    </Page>
  );
}
