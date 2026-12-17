import { css } from '@emotion/css';
import { useState } from 'react';

import { type GrafanaTheme2, store } from '@grafana/data';
import { selectors } from '@grafana/e2e-selectors';
import { t } from '@grafana/i18n';
import { config } from '@grafana/runtime';
import { Alert, useStyles2 } from '@grafana/ui';

export const ENVIRONMENT_BANNER_DISMISSED_KEY = 'grafana.environmentBanner.dismissed';

/**
 * Non-production instances should show a warning banner so operators do not
 * mistake staging/dev for prod. `config.buildInfo.env` mirrors the backend
 * `app_mode` setting (`development` or `production`).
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
    store.set(ENVIRONMENT_BANNER_DISMISSED_KEY, true);
    setDismissed(true);
  };

  return (
    <Alert
      className={styles.banner}
      severity="warning"
      // A warning Alert defaults to role="alert"; this is informational, so announce it politely.
      role="status"
      data-testid={selectors.components.EnvironmentBanner.container}
      closeButtonTestId={selectors.components.EnvironmentBanner.dismissButton}
      title={t('environment-banner.title', 'Non-production environment')}
      onRemove={onDismiss}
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
