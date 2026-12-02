// tinycolor2 uses `export = tinycolor` (CommonJS). Use `import = require` so the
// import stays callable under every TypeScript version (the project builds with
// 3.9, but modern editors use newer TS that rejects calling an `import * as`
// namespace of an `export =` module).
import tinycolor = require('tinycolor2');

import {
  ColorAdjustment,
  ReadabilityRatios,
  inactiveElementAlpha,
  ColorSettings,
  ColorAdjustmentOptions,
  defaultAmountToDarkenLighten,
  defaultSaturation,
  defaultMuddyDesaturateAmount,
  defaultMuddyDarkenAmount,
  defaultVibrantSaturateAmount,
  defaultVibrantLightnessAmount,
  vibrantLightnessThreshold,
} from './models';
import {
  getColorCustomizationConfigFromWorkspace,
  getDarkForegroundColorOrOverride,
  getLightForegroundColorOrOverride,
} from './configuration';

export function getColorHex(color = '') {
  return formatHex(tinycolor(color));
}

export function getBackgroundColorHex(color = '') {
  return formatHex(tinycolor(color));
}

export function getInactiveBackgroundColorHex(backgroundColor = '') {
  const background = tinycolor(backgroundColor);
  background.setAlpha(inactiveElementAlpha);
  return formatHex(background);
}

export function getBackgroundHoverColorHex(backgroundColor = '') {
  const background = tinycolor(backgroundColor);
  const hoverColor = background.isLight() ? background.darken() : background.lighten();
  return formatHex(hoverColor);
}

export function getForegroundColorHex(backgroundColor = '') {
  const background = tinycolor(backgroundColor);
  const foreground = background.isLight()
    ? getDarkForegroundColorOrOverride()
    : getLightForegroundColorOrOverride();
  return formatHex(tinycolor(foreground));
}

export function getInactiveForegroundColorHex(backgroundColor = '') {
  const foreground = tinycolor(getForegroundColorHex(backgroundColor));
  foreground.setAlpha(inactiveElementAlpha);
  return formatHex(foreground);
}

export function getReadableAccentColorHex(backgroundColor = '', ratio = ReadabilityRatios.Text) {
  const background = tinycolor(backgroundColor);

  // Get an initial color for the badge as the first in a triad (120 degrees)
  // from the background color since it will be a more pleasing shade than
  // pure complementary (180 degrees).
  const foreground = background.triad()[1];

  // Convert the color to HSL to work with the channels individually
  // eslint-disable-next-line prefer-const
  let { h, s, l } = foreground.toHsl();

  // When there is no saturation we have some kind of grayscale color,
  // which for accent purposes should be colorized artificially
  if (s === 0) {
    // Spin the hue in the case of no saturation (grayscale). The spin is
    // deterministic based on the lightness of the color (0 to 1) and will
    // be mapped to one of the 6 primary and secondary hues (60 degree steps).
    h = 60 * Math.round(l * 6);
  }

  // Increase the saturation to 50% (defaultSaturation)
  // for any color that is very desaturated
  // to provide more of an accent in the manner that themes normally would
  if (s < 0.15) {
    s = defaultSaturation;
  }

  // Create an array of 16 shades of the accent color from no luminance
  // (black) to full luminance (white) and determine the contrast ratio
  // of each against the background.
  const shadeCount = 16;
  const shadeValue = 1 / shadeCount;
  const shadesWithRatios = [...Array(shadeCount).keys()].map(index => {
    const shade = tinycolor({ h, s, l: index * shadeValue });
    return {
      contrast: tinycolor.readability(shade, background),
      hex: formatHex(shade),
    };
  });

  // Sort the shades by their contrast ratio from least to greatest so that
  // we can find the first shade that meets the readability threshold, but has
  // the least contrast of those that do.
  shadesWithRatios.sort((shade1, shade2) => shade1.contrast - shade2.contrast);
  const firstReadableShade = shadesWithRatios.find(shade => {
    return shade.contrast >= ratio;
  });

  // Return the first readable shade that meets
  // the threshold or white if none of them do
  return firstReadableShade ? firstReadableShade.hex : '#ffffff';
}

export function getBadgeBackgroundColorHex(backgroundColor = '') {
  return getReadableAccentColorHex(backgroundColor, ReadabilityRatios.UserInterfaceLow);
}

export function getDebuggingBackgroundColorHex(
  backgroundColor = '',
  saturateAmount = defaultVibrantSaturateAmount,
  lightnessAmount = defaultVibrantLightnessAmount,
) {
  // A more vibrant version of the same hue, so the status bar visibly changes
  // while an app is running/debugging without switching to a different color.
  // Saturate it, then lighten it (or darken it, if it's already light).
  const color = tinycolor(backgroundColor);
  const { s, l } = color.toHsl();
  // Saturating a gray would tint it red (its hue is 0), so leave grays alone.
  const vibrant = s > 0 ? color.saturate(saturateAmount) : color;
  const adjusted =
    l < vibrantLightnessThreshold
      ? vibrant.lighten(lightnessAmount)
      : vibrant.darken(lightnessAmount);
  return formatHex(adjusted);
}

export function getAdjustedColorHex(color = '', adjustment: ColorAdjustment) {
  switch (adjustment) {
    case ColorAdjustmentOptions.lighten:
      return getLightenedColorHex(color);

    case ColorAdjustmentOptions.darken:
      return getDarkenedColorHex(color);

    default:
      return color;
  }
}
export function getLightenedColorHex(color = '', amount = defaultAmountToDarkenLighten) {
  return formatHex(tinycolor(color).lighten(amount));
}

export function getDarkenedColorHex(color: string, amount = defaultAmountToDarkenLighten) {
  return formatHex(tinycolor(color).darken(amount));
}

export function getMuddyDarkColorHex(
  color = '',
  desaturateAmount = defaultMuddyDesaturateAmount,
  darkenAmount = defaultMuddyDarkenAmount,
) {
  // Wash out the color (muddy) and then darken it, giving a dimmed
  // "this window is idle" appearance that can be reversed by re-applying
  // the original color.
  return formatHex(tinycolor(color).desaturate(desaturateAmount).darken(darkenAmount));
}

export function getRandomColorHex() {
  return formatHex(tinycolor.random());
}

export function getColorBrightness(input = '') {
  return tinycolor(input).getBrightness();
}

export function getColorComplementHex(input = '') {
  return formatHex(tinycolor(input).complement());
}

export function getReadabilityRatio(backgroundColor = '', foregroundColor = '') {
  return tinycolor.readability(tinycolor(backgroundColor), tinycolor(foregroundColor));
}

export function isValidColorInput(input: string) {
  const isValid = typeof input === 'string' && tinycolor(input).isValid();
  return isValid;
}

export function deletePeacocksColorCustomizations() {
  const newColorCustomizations = getColorCustomizationConfigFromWorkspace();

  Object.values(ColorSettings).forEach(setting => {
    delete newColorCustomizations[setting];
  });
  return newColorCustomizations;
}

function formatHex(color: tinycolor.Instance) {
  return color.getAlpha() < 1 ? color.toHex8String() : color.toHexString();
}
