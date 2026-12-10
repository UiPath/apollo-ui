import { styled } from '@mui/material';
import token, { FontVariantToken } from '@uipath/apollo-core';
import type { TitledChatHistoryGroup } from '@uipath/apollo-react/chat/headless/hooks/use-chat-history';
import { useChatState } from '@uipath/apollo-react/chat/headless/providers/chat-state-provider';
import { ApTypography } from '@uipath/apollo-react/material/components/ap-typography';
import React from 'react';
import { trimmed } from '../../../../theme/densityVars';
import { AutopilotChatHistoryItem } from './chat-history-item';

const GroupContainer = styled('div')<{ compactMode: boolean }>(({ compactMode }) => ({
  marginBottom: compactMode ? token.Spacing.SpacingXs : token.Spacing.SpacingBase,
}));

const GroupTitle = styled('h2')(() => ({
  '&&': {
    padding: `${trimmed(token.Padding.PadXl)} ${token.Padding.PadL}`,
    margin: `0 ${token.Spacing.SpacingBase}`,
  },
}));

interface AutopilotChatHistoryGroupProps {
  group: TitledChatHistoryGroup;
  isHistoryOpen: boolean;
}

const AutopilotChatHistoryGroupComponent: React.FC<AutopilotChatHistoryGroupProps> = ({
  group,
  isHistoryOpen,
}) => {
  const { spacing } = useChatState();

  return (
    <GroupContainer compactMode={spacing.compactMode}>
      <GroupTitle>
        <ApTypography variant={FontVariantToken.fontSizeSBold} color={'var(--color-foreground)'}>
          {group.title}
        </ApTypography>
      </GroupTitle>

      <div>
        {group.items.map((item) => (
          <AutopilotChatHistoryItem key={item.id} item={item} isHistoryOpen={isHistoryOpen} />
        ))}
      </div>
    </GroupContainer>
  );
};

export const AutopilotChatHistoryGroup = React.memo(AutopilotChatHistoryGroupComponent);
