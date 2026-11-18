/** The `--tex` paper tile over a colour, for paper boxes inside a screen (`.mini`, `.aids-wrap`). */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { TextureFill } from '@/components/shelf/TextureFill';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';

export const PaperTile = memo(function PaperTile({ colour, texture }: { readonly colour: string; readonly texture: boolean }) {
  return (
    <View {...HIDDEN_FROM_SCREEN_READERS} pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colour }]}>
      {texture ? <TextureFill name="tex" /> : null}
    </View>
  );
});
