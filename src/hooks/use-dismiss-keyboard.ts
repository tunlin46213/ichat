import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, type RefObject } from 'react';
import { Keyboard } from 'react-native';

/**
 * Closes the keyboard when something opens on top of a screen that was being typed in
 * (call screen, photo viewer, story, sheets). The text field underneath keeps its focus
 * otherwise, and the keyboard stays up over the new screen, hiding its buttons.
 *
 * `open`: only while true (a sheet that is mounted but hidden must not close the
 * keyboard). `trigger`: closes it again whenever this value changes (a call's state).
 */
export function useDismissKeyboard(open = true, trigger?: unknown) {
  useEffect(() => {
    if (open) Keyboard.dismiss();
  }, [open, trigger]);
}

/**
 * Lets go of a text field when its screen is covered by another one (profile, story…):
 * on iOS a pushed screen doesn't take focus, so the keyboard would stay up on top of it.
 */
export function useBlurOnLeave(ref: RefObject<{ blur: () => void } | null>) {
  useFocusEffect(
    useCallback(
      () => () => {
        ref.current?.blur();
      },
      [ref]
    )
  );
}
