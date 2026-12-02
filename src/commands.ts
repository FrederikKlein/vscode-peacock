import {
  isValidColorInput,
  getRandomColorHex,
  getDarkenedColorHex,
  getLightenedColorHex,
  getMuddyDarkColorHex,
} from './color-library';
import { applyColor, unapplyColors, updateColorSetting } from './apply-color';
import { State, peacockGreen, docsUri } from './models';
import {
  getDarkenLightenPercentage,
  getRandomFavoriteColor,
  getSurpriseMeFromFavoritesOnly,
  addNewFavoriteColor,
  writeRecommendedFavoriteColors,
  updatePeacockColor,
  getEnvironmentAwareColor,
  updatePeacockRemoteColor,
  updatePeacockRemoteColorInUserSettings,
  updatePeacockColorInUserSettings,
  getFavoriteColors,
} from './configuration';
import { promptForColor, promptForFavoriteColor, promptForFavoriteColorName } from './inputs';

import { resetLiveSharePreviousColors } from './live-share';
import { notify } from './notification';
import {
  saveActiveBaseColorWorkspaceMemento,
  getActiveBaseColorWorkspaceMemento,
} from './mementos';
import * as vscode from 'vscode';

export async function removeAllPeacockColorsHandler() {
  await resetWorkspaceColorsHandler();
  await updatePeacockColorInUserSettings(undefined);
  await updatePeacockRemoteColorInUserSettings(undefined);
  return State.extensionContext;
}

export async function showDocumentationHandler() {
  await vscode.env.openExternal(docsUri);
  return State.extensionContext;
}

export async function resetWorkspaceColorsHandler() {
  await resetLiveSharePreviousColors();
  await unapplyColors();
  await updatePeacockColor(undefined);
  await updatePeacockRemoteColor(undefined);
  return State.extensionContext;
}

export async function saveColorToFavoritesHandler() {
  const color = getEnvironmentAwareColor();
  if (color) {
    const name = await promptForFavoriteColorName(color);
    if (!name) {
      return;
    }
    await addNewFavoriteColor(name, color);
  }
  return State.extensionContext;
}

export async function enterColorHandler(color?: string) {
  const input = color ? color : await promptForColor();
  if (!input) {
    return;
  }
  if (!isValidColorInput(input)) {
    throw new Error(`Invalid HEX or named color "${input}"`);
  }
  await applyColor(input);
  await updateColorSetting(input);
  return State.extensionContext;
}

export async function changeColorToRandomHandler() {
  const surpriseMeFromFavoritesOnly = getSurpriseMeFromFavoritesOnly();
  let color = '';

  if (surpriseMeFromFavoritesOnly) {
    const o = getRandomFavoriteColor();
    if (!o) {
      notify(
        'No favorites exist. Add some favorites if you want to use the surprise me from favorites feature',
      );
      return State.extensionContext;
    }
    color = o.value;
  } else {
    color = getRandomColorHex();
  }

  await applyColor(color);
  await updateColorSetting(color);
  return State.extensionContext;
}

export async function addRecommendedFavoritesHandler() {
  await writeRecommendedFavoriteColors();
  return State.extensionContext;
}

export async function changeColorToPeacockGreenHandler() {
  await applyColor(peacockGreen);
  await updateColorSetting(peacockGreen);
  return State.extensionContext;
}

export async function changeColorToFavoriteHandler() {
  // Remember the color we started with
  const startingColor = getEnvironmentAwareColor();
  const favoriteColor = await promptForFavoriteColor();

  if (isValidColorInput(favoriteColor)) {
    // We have a valid Favorite color,
    // apply it and write the new color to settings
    await applyColor(favoriteColor);
    await updateColorSetting(favoriteColor);
  } else if (startingColor) {
    // No favorite was selected.
    // We need to re-apply the starting color
    // and write the new color to settings
    await applyColor(startingColor);
    await updateColorSetting(startingColor);
  } else {
    // No favorite was selected. We had no color to start, either.
    // We need re unapply the colors, and NOT write a color to settings.
    await unapplyColors();
  }
  return State.extensionContext;
}

export async function darkenHandler() {
  const color = getEnvironmentAwareColor();
  if (color) {
    const darkenLightenPercentage = getDarkenLightenPercentage();
    const darkenedColor = getDarkenedColorHex(color, darkenLightenPercentage);
    await applyColor(darkenedColor);
    await updateColorSetting(darkenedColor);
  }
  return State.extensionContext;
}

export async function lightenHandler() {
  const color = getEnvironmentAwareColor();
  if (color) {
    const darkenLightenPercentage = getDarkenLightenPercentage();
    const lightenedColor = getLightenedColorHex(color, darkenLightenPercentage);
    await applyColor(lightenedColor);
    await updateColorSetting(lightenedColor);
  }
  return State.extensionContext;
}

export async function showAndCopyCurrentColorHandler() {
  const color = getEnvironmentAwareColor();
  if (!color) {
    return;
  }
  const msg = color
    ? `Peacock's color is ${color} and has been copied to your clipboard.`
    : 'There is no Peacock color set at this time.';
  vscode.env.clipboard.writeText(color);
  notify(msg, true);
  return State.extensionContext;
}

async function applyFavoriteByName(names: string[]) {
  // Find a favorite whose name matches any of the accepted names (case-insensitive).
  const { values: favorites } = getFavoriteColors();
  const wanted = names.map(n => n.toLowerCase());
  const favorite = favorites.find(f => wanted.includes(f.name.trim().toLowerCase()));

  if (!favorite) {
    notify(
      `No favorite color named "${names[0]}" was found. Add one to your "peacock.favoriteColors" setting.`,
      true,
    );
    return;
  }

  await applyColor(favorite.value);
  await updateColorSetting(favorite.value);
  // Remember this as the active (non-idle) color so "activate" can restore it later.
  await saveActiveBaseColorWorkspaceMemento(favorite.value);
}

export async function changeColorToSecondaryHandler() {
  await applyFavoriteByName(['Secondary', 'Second']);
  return State.extensionContext;
}

export async function changeColorToTertiaryHandler() {
  await applyFavoriteByName(['Tertiary', 'Third']);
  return State.extensionContext;
}

export async function changeColorToFourthHandler() {
  await applyFavoriteByName(['Fourth', 'Quaternary']);
  return State.extensionContext;
}

export async function changeColorToFifthHandler() {
  await applyFavoriteByName(['Fifth', 'Quinary']);
  return State.extensionContext;
}

export async function idleHandler() {
  // Derive the muddy color from the stored active (non-idle) base color so that
  // running "idle" repeatedly does not keep darkening an already-dimmed color.
  let baseColor = getActiveBaseColorWorkspaceMemento();
  if (!baseColor) {
    // Nothing has been selected yet in this workspace: capture whatever color is
    // currently applied so that "activate" has something to restore to.
    baseColor = getEnvironmentAwareColor();
    if (baseColor) {
      await saveActiveBaseColorWorkspaceMemento(baseColor);
    }
  }

  if (!baseColor) {
    notify('There is no color set to make idle.', true);
    return State.extensionContext;
  }

  const muddyColor = getMuddyDarkColorHex(baseColor);
  await applyColor(muddyColor);
  await updateColorSetting(muddyColor);
  return State.extensionContext;
}

export async function activateHandler() {
  const baseColor = getActiveBaseColorWorkspaceMemento();
  if (!baseColor) {
    notify(
      'There is no active color to restore. Run Colour: Second, Third, Fourth, or Fifth first.',
      true,
    );
    return State.extensionContext;
  }
  await applyColor(baseColor);
  await updateColorSetting(baseColor);
  return State.extensionContext;
}
