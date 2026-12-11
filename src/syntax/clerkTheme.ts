import type { ClerkProviderProps } from '@clerk/react'

/**
 * Clerk's screens in Syntax's look, the same as on Syntax (copied from
 * syntax-platform/syntax src/site/clerkTheme.ts, its DECISIONS.md N48). Canvas
 * and Syntax share one Clerk application, so a person sees one sign-in.
 *
 * Every Clerk element we style gets one of our own classes through
 * `appearance.elements` (string values only), and clerkAppearance.css styles
 * those classes. No stylesheet rule names a `cl-` class and no element style
 * uses a nested selector: Clerk warns that those "depend on the internal DOM
 * structure" and may break on its updates. Colours, type and radius come in
 * through `variables`, all as our own CSS custom properties, so light and dark
 * follow the site with no second theme.
 */

type Appearance = NonNullable<ClerkProviderProps['appearance']>
type Localization = NonNullable<ClerkProviderProps['localization']>

export const clerkAppearance: Appearance = {
  options: {
    // Our window animates; Clerk's own height animations would fight it.
    animations: false,
    shimmer: false,
    socialButtonsVariant: 'blockButton',
    socialButtonsPlacement: 'top',
    logoPlacement: 'none',
  },
  variables: {
    colorPrimary: 'var(--sx-accent)',
    colorPrimaryForeground: 'var(--sx-accent-ink)',
    colorBackground: 'var(--sx-bg)',
    colorForeground: 'var(--sx-ink)',
    colorInput: 'var(--sx-bg)',
    colorInputForeground: 'var(--sx-ink)',
    colorMuted: 'var(--sx-tint-1)',
    colorMutedForeground: 'var(--sx-ink-muted)',
    colorNeutral: 'var(--sx-ink)',
    colorBorder: 'var(--sx-border)',
    colorDanger: 'var(--sx-danger-ink)',
    colorRing: 'var(--sx-accent)',
    colorModalBackdrop: 'var(--sx-backdrop)',
    colorShadow: 'transparent',
    borderRadius: 'var(--sx-radius-md)',
    fontFamily: 'var(--sx-font-sans)',
    fontFamilyMono: 'var(--sx-font-mono)',
    // Semibold is for titles only (rule 5): Clerk's bold becomes semibold.
    fontWeight: { normal: 400, medium: 500, semibold: 600, bold: 600 },
    fontSize: {
      xs: 'var(--sx-text-meta)',
      sm: 'var(--sx-text-meta)',
      md: 'var(--sx-text-body)',
      lg: 'var(--sx-text-item)',
      xl: 'var(--sx-text-title)',
    },
  },
  elements: {
    rootBox: 'sx-ck-root',
    cardBox: 'sx-ck-card-box',
    card: 'sx-ck-card',
    header: 'sx-ck-header',
    headerTitle: 'sx-ck-title',
    headerSubtitle: 'sx-ck-subtitle',
    main: 'sx-ck-main',
    socialButtons: 'sx-ck-social',
    socialButtonsBlockButton: 'sx-ck-capsule',
    socialButtonsBlockButtonText: 'sx-ck-capsule-text',
    socialButtonsIconButton: 'sx-ck-capsule sx-ck-capsule-icon',
    lastAuthenticationStrategyBadge: 'sx-ck-badge',
    dividerRow: 'sx-ck-divider',
    dividerLine: 'sx-ck-divider-line',
    dividerText: 'sx-ck-divider-text',
    form: 'sx-ck-form',
    formFieldLabel: 'sx-ck-label',
    formFieldAction: 'sx-ck-link',
    formFieldInput: 'sx-ck-input',
    formFieldInputShowPasswordButton: 'sx-ck-eye',
    formFieldErrorText: 'sx-ck-error',
    formFieldWarningText: 'sx-ck-hint',
    formFieldInfoText: 'sx-ck-hint',
    formFieldHintText: 'sx-ck-hint',
    formFieldSuccessText: 'sx-ck-hint',
    formFieldCheckboxInput: 'sx-ck-check',
    formButtonPrimary: 'sx-ck-primary',
    formButtonReset: 'sx-ck-quiet',
    formResendCodeLink: 'sx-ck-link',
    otpCodeFieldInput: 'sx-ck-code',
    otpCodeFieldErrorText: 'sx-ck-error',
    alternativeMethodsBlockButton: 'sx-ck-capsule',
    backLink: 'sx-ck-link',
    headerBackLink: 'sx-ck-link',
    identityPreview: 'sx-ck-identity',
    identityPreviewText: 'sx-ck-identity-text',
    identityPreviewEditButton: 'sx-ck-link',
    alert: 'sx-ck-alert',
    alertText: 'sx-ck-alert-text',
    alertIcon: 'sx-ck-alert-icon',
    footer: 'sx-ck-footer',
    footerAction: 'sx-ck-footer-action',
    footerActionText: 'sx-ck-footer-text',
    footerActionLink: 'sx-ck-link',
    footerPagesLink: 'sx-ck-footer-text',
    // The account modal (Clerk's own window, opened from the profile menu).
    modalBackdrop: 'sx-ck-backdrop',
    modalContent: 'sx-ck-modal',
    modalCloseButton: 'sx-ck-close',
    navbar: 'sx-ck-navbar',
    navbarButton: 'sx-ck-nav-button',
    navbarMobileMenuRow: 'sx-ck-nav-mobile',
    scrollBox: 'sx-ck-scroll',
    pageScrollBox: 'sx-ck-scroll',
    profilePage: 'sx-ck-profile',
    profileSection: 'sx-ck-section',
    profileSectionTitleText: 'sx-ck-section-title',
    profileSectionPrimaryButton: 'sx-ck-link',
    badge: 'sx-ck-badge',
    menuList: 'sx-ck-menu',
    menuItem: 'sx-ck-menu-item',
    userButtonPopoverCard: 'sx-ck-popover',
    userButtonPopoverActionButton: 'sx-ck-menu-item',
    userButtonPopoverFooter: 'sx-ck-footer',
  },
}

/**
 * The sign-in and sign-up forms inside the Sign In window: flat (the window is
 * the card), and without Clerk's "Don't have an account?" line, whose link
 * would leave the site: the window's own Sign In / Sign Up capsule does that.
 */
export function clerkEmbedAppearance({ autoFocus }: { autoFocus: boolean }): Appearance {
  return {
    options: { elevation: 'flush', autoFocus },
    elements: {
      cardBox: 'sx-ck-flat',
      card: 'sx-ck-flat',
      footer: 'sx-ck-flat',
      footerAction: 'sx-ck-hidden',
    },
  }
}

export const clerkLocalization: Localization = {
  dividerText: 'or',
  socialButtonsBlockButton: 'Continue With {{provider|titleize}}',
  formButtonPrimary: 'Continue',
  formFieldLabel__emailAddress: 'Email Address',
  formFieldLabel__emailAddress_username: 'Email Address or Username',
  formFieldLabel__username: 'Username',
  formFieldLabel__password: 'Password',
  formFieldLabel__firstName: 'First Name',
  formFieldLabel__lastName: 'Last Name',
  formFieldAction__forgotPassword: 'Forgot Password?',
  formFieldHintText__optional: 'Optional',
  backButton: 'Back',
  signIn: {
    start: {
      title: 'Welcome Back',
      subtitle: 'Sign in with your Syntax account to make courses.',
    },
    password: {
      title: 'Enter Your Password',
      subtitle: 'Enter the password for your Syntax account.',
    },
    emailCode: {
      title: 'Check Your Email',
      subtitle: 'Enter the code we sent to finish signing in.',
    },
    forgotPassword: {
      title: 'Reset Your Password',
      subtitle_email: 'Enter the code we sent to your email to choose a new password.',
    },
    resetPassword: { title: 'Choose a New Password' },
  },
  signUp: {
    start: {
      title: 'Create Your Account',
      subtitle: 'One Syntax account for learning and for making courses.',
    },
    emailCode: {
      title: 'Check Your Email',
      subtitle: 'Enter the code we sent to verify your email address.',
    },
  },
  userProfile: {
    navbar: { title: 'Your Account', description: 'Manage how you sign in to Syntax.' },
  },
  unstable__errors: {
    form_code_incorrect: 'That code did not match. Try again or request a new code.',
    form_identifier_not_found: "We couldn't find that account. Check the spelling, or choose Sign Up above.",
  },
}
