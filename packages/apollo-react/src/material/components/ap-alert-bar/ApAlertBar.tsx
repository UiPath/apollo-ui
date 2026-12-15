import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloseIcon from '@mui/icons-material/Close';
import ErrorIcon from '@mui/icons-material/Error';
import InfoIcon from '@mui/icons-material/Info';
import WarningIcon from '@mui/icons-material/Warning';
import { IconButton, styled } from '@mui/material';
import token, { FontVariantToken } from '@uipath/apollo-core';
import React, { useCallback, useState } from 'react';

import { StatusTypes } from '../../../types/statusTypes';
import { headerHeight, headerPaddingY, iconSize, toolbarButtonSize } from '../../theme/densityVars';
import { ApTypography } from '../ap-typography';
import type { AlertBarStatus, ApAlertBarProps } from './ApAlertBar.types';

const statusIconMap = {
  [StatusTypes.INFO]: InfoIcon,
  [StatusTypes.WARNING]: WarningIcon,
  [StatusTypes.ERROR]: ErrorIcon,
  [StatusTypes.SUCCESS]: CheckCircleIcon,
};

const AlertBarContainer = styled('div')<{ status: AlertBarStatus }>(({ status }) => {
  let borderColor: string;
  let backgroundColor: string;
  let iconColor: string;

  switch (status) {
    case StatusTypes.INFO:
      borderColor = 'var(--color-info-icon)';
      backgroundColor = 'var(--color-info-background)';
      iconColor = 'var(--color-info-icon)';
      break;
    case StatusTypes.WARNING:
      borderColor = 'var(--color-warning-icon)';
      backgroundColor = 'var(--color-warning-background)';
      iconColor = 'var(--color-warning-icon)';
      break;
    case StatusTypes.ERROR:
      borderColor = 'var(--color-error-icon)';
      backgroundColor = 'var(--color-error-background)';
      iconColor = 'var(--color-error-icon)';
      break;
    case StatusTypes.SUCCESS:
      borderColor = 'var(--color-success-icon)';
      backgroundColor = 'var(--color-success-background)';
      iconColor = 'var(--color-success-icon)';
      break;
    default:
      borderColor = 'var(--color-info-icon)';
      backgroundColor = 'var(--color-info-background)';
      iconColor = 'var(--color-info-icon)';
  }

  return {
    minHeight: headerHeight('40px'),
    display: 'flex',
    border: `1px solid ${borderColor}`,
    backgroundColor,
    '--icon-color': iconColor,
  };
});

const IconContainer = styled('div')({
  // Each part made a 40px bar with its paddings. Compact: 28px.
  padding: `${headerPaddingY('11px', '40px')} ${token.Padding.PadL} 0`,
  color: 'var(--icon-color)',

  // Block-level so the icon doesn't sit on the inherited line box, which
  // pushes it down in hosts with a taller line-height (e.g. Tailwind's 1.5).
  '& .MuiSvgIcon-root': {
    display: 'block',
    width: iconSize(token.Icon.IconS),
    height: iconSize(token.Icon.IconS),
  },
});

const TextContent = styled('div')({
  // The compact line is 2px shorter (18px), so the paddings lose 2px less: 5 + 18 + 5 = 28px.
  padding: `${headerPaddingY(token.Padding.PadXl, '38px')} ${token.Spacing.SpacingL} ${headerPaddingY(token.Padding.PadXl, '38px')} 0`,
  width: '100%',

  // Block-level so the first line's height comes from the typography token
  // rather than the inherited line-height, keeping it aligned with the icon.
  '& > .MuiTypography-root': {
    display: 'block',
  },
});

const CancelButton = styled('div')({
  padding: `${headerPaddingY(token.Padding.PadL, '40px')} ${token.Padding.PadL} ${headerPaddingY(token.Padding.PadL, '40px')} 0`,
  height: toolbarButtonSize(token.Icon.IconM),

  '& .MuiIconButton-root': {
    padding: 0,
    width: toolbarButtonSize(token.Icon.IconM),
    height: toolbarButtonSize(token.Icon.IconM),
  },
});

/**
 * ApAlertBar displays contextual feedback messages for user actions.
 * Supports info, warning, error, and success statuses with optional dismiss functionality.
 */
export const ApAlertBar = React.forwardRef<HTMLDivElement, ApAlertBarProps>(
  ({ status = StatusTypes.INFO, cancelable = true, onCancel, children, className, sx }, ref) => {
    const [visible, setVisible] = useState(true);

    const onDismiss = useCallback(() => {
      setVisible(false);
      onCancel?.();
    }, [onCancel]);

    const StatusIcon = statusIconMap[status];

    if (!visible) {
      return null;
    }

    return (
      <AlertBarContainer ref={ref} status={status} className={className} sx={sx}>
        <IconContainer>
          <StatusIcon />
        </IconContainer>
        <TextContent>
          <ApTypography variant={FontVariantToken.fontSizeM} color="var(--color-foreground)">
            {children}
          </ApTypography>
        </TextContent>
        {cancelable && (
          <CancelButton>
            <IconButton size="small" onClick={onDismiss} aria-label="Dismiss">
              <CloseIcon />
            </IconButton>
          </CancelButton>
        )}
      </AlertBarContainer>
    );
  }
);

ApAlertBar.displayName = 'ApAlertBar';
