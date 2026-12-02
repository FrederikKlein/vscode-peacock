import * as vscode from 'vscode';

export const extensionShortName = 'peacock';
export const extensionId = 'FrederikKlein.Peacockier';
export const favoriteColorSeparator = '->';

export const docsUri = vscode.Uri.parse('https://johnpapa.github.io/vscode-peacock/');

// Matches the default inactive alpha in VS Code of 0x99
// represented in 0-1 range for tinycolor.setAlpha()
export const inactiveElementAlpha = 0x99 / 0xff;

export const defaultAmountToDarkenLighten = 10;

export const defaultSaturation = 0.5;

// Amounts (0-100) used by the "idle" command to turn a color into a
// muddy, dark version of itself: wash out the saturation, then darken it.
export const defaultMuddyDesaturateAmount = 40;
export const defaultMuddyDarkenAmount = 25;

// Amounts (0-100) used to turn a color into a more vibrant version of itself
// for the status bar while an app is running/debugging.
export const defaultVibrantSaturateAmount = 30;
export const defaultVibrantLightnessAmount = 10;
// Colors with an HSL lightness (0-1) below this are lightened, others darkened.
export const vibrantLightnessThreshold = 0.6;

export const azureBlue = '#007fff';
export const peacockGreen = '#42b883';

export const peacockMementos = {
  favoritesVersion: `${extensionShortName}.favoritesVersion`,
  // The active (non-idle) color for the current workspace, so "activate"
  // can restore it after "idle" has dimmed the workspace.
  activeBaseColor: `${extensionShortName}.activeBaseColor`,
};

export const timeout = async (ms = 200) => new Promise(resolve => setTimeout(resolve, ms));

export const isObjectEmpty = (o: {} | undefined) =>
  typeof o === 'object' && Object.keys(o).length === 0;
