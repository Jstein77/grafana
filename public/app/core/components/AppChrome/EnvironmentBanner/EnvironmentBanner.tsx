import { css } from '@emotion/css';
import { useState } from 'react';

import { type GrafanaTheme2, store } from '@grafana/data';
import { selectors } from '@grafana/e2e-selectors';
import { t } from '@grafana/i18n';
import { config } from '@grafana/runtime';
import { Alert, Button, useStyles2 } from '@grafana/ui';

export const ENVIRONMENT_BANNER_DISMISSED_KEY = 'grafana.environmentBanner.dismissed';
export const ENVIRONMENT_BANNER_HEIGHT_VAR = '--environment-banner-height';

/**
 * Non-production instances should show a warning banner so operators do not
 * mistake staging/dev for prod. `config.buildInfo.env` is `development` or
 * `production` (see GrafanaBootConfig); anything other than `production` is
 * treated as non-production so unknown values fail toward showing the banner.
 */
export function shouldShowEnvironmentBanner(env: string, dismissed: boolean): boolean {
  return env !== 'production' && !dismissed;
}

export function EnvironmentBanner() {
  const styles = useStyles2(getStyles);
  const [dismissed, setDismissed] = useState(() => store.getBool(ENVIRONMENT_BANNER_DISMISSED_KEY, false));

  if (!shouldShowEnvironmentBanner(config.buildInfo.env, dismissed)) {
    return null;
  }

  const onDismiss = () => {
    store.set(ENVIRONMENT_BANNER_DISMISSED_KEY, 'true');
    setDismissed(true);
  };

  // Alert's built-in close button does not forward a data-testid, so the dismiss control is rendered via `action`.
  return (
    <Alert
      className={styles.banner}
      severity="warning"
      role="status"
      data-testid={selectors.components.EnvironmentBanner.container}
      title={t('environment-banner.title', 'Non-production environment')}
      action={
        <Button
          aria-label={t('environment-banner.dismiss', 'Close alert')}
          data-testid={selectors.components.EnvironmentBanner.dismissButton}
          icon="times"
          fill="text"
          variant="secondary"
          type="button"
          onClick={onDismiss}
        />
      }
    >
      {t('environment-banner.body', 'Do not use this instance for production changes.')}
    </Alert>
  );
}

const getStyles = (theme: GrafanaTheme2) => ({
  banner: css({
    margin: 0,
    borderRadius: 'unset',
    borderLeft: 'none',
    borderRight: 'none',
    borderTop: 'none',
  }),
});
