/**
 * Rule registry. Adding a new audit rule = create a rule file exporting
 * `rule: AuditRule` and list it here. Nothing else in the app changes.
 */
import type { AuditRule } from "../types";

import { rule as lighthouseScore } from "./performance/lighthouse-score";
import { rule as largestContentfulPaint } from "./performance/largest-contentful-paint";
import { rule as firstContentfulPaint } from "./performance/first-contentful-paint";
import { rule as javascriptSize } from "./performance/javascript-size";
import { rule as largeImages } from "./performance/large-images";

import { rule as missingAltText } from "./accessibility/missing-alt-text";
import { rule as colorContrast } from "./accessibility/color-contrast";
import { rule as missingLabels } from "./accessibility/missing-labels";
import { rule as missingTitle } from "./accessibility/missing-title";
import { rule as keyboardNavigation } from "./accessibility/keyboard-navigation";

import { rule as ctaPresence } from "./ux/cta-presence";
import { rule as loadingStates } from "./ux/loading-states";
import { rule as emptyStates } from "./ux/empty-states";
import { rule as successMessages } from "./ux/success-messages";
import { rule as brokenNavigation } from "./ux/broken-navigation";
import { rule as javascriptErrors } from "./ux/javascript-errors";

import { rule as requiredFields } from "./forms/required-fields";
import { rule as inputValidation } from "./forms/input-validation";
import { rule as errorMessages } from "./forms/error-messages";

import { rule as brokenLinks } from "./navigation/broken-links";
import { rule as footerPresent } from "./navigation/footer-present";
import { rule as contactPage } from "./navigation/contact-page";

import { rule as desktopViewport } from "./responsive/desktop";
import { rule as tabletViewport } from "./responsive/tablet";
import { rule as mobileViewport } from "./responsive/mobile";

import { rule as https } from "./trust/https";
import { rule as privacyPolicy } from "./trust/privacy-policy";
import { rule as termsPage } from "./trust/terms-page";
import { rule as contactInformation } from "./trust/contact-information";

import { rule as placeholderText } from "./content/placeholder-text";
import { rule as headingStructure } from "./content/heading-structure";

import { rule as fontConsistency } from "./visual/font-consistency";
import { rule as buttonConsistency } from "./visual/button-consistency";

export const RULES: readonly AuditRule[] = [
  lighthouseScore,
  largestContentfulPaint,
  firstContentfulPaint,
  javascriptSize,
  largeImages,
  missingAltText,
  colorContrast,
  missingLabels,
  missingTitle,
  keyboardNavigation,
  ctaPresence,
  loadingStates,
  emptyStates,
  successMessages,
  brokenNavigation,
  javascriptErrors,
  requiredFields,
  inputValidation,
  errorMessages,
  brokenLinks,
  footerPresent,
  contactPage,
  desktopViewport,
  tabletViewport,
  mobileViewport,
  https,
  privacyPolicy,
  termsPage,
  contactInformation,
  placeholderText,
  headingStructure,
  fontConsistency,
  buttonConsistency,
];
