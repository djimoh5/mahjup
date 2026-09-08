import { useState } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import ButtonBase from '@mui/material/ButtonBase';
import CircularProgress from '@mui/material/CircularProgress';
import { TrophyIcon } from './icons/Icons';
import { LeagueVisibility } from '../../model/league.model';
import type { League } from '../../model/league.model';

interface Props {
  league: League;
  isMember: boolean;
  isOwner: boolean;
  onOpen: () => void;
  onJoin?: () => Promise<void>;
}

export default function LeagueCard({ league, isMember, isOwner, onOpen, onJoin }: Props) {
  const [isJoining, setIsJoining] = useState(false);

  async function handleJoin(e: React.MouseEvent) {
    e.stopPropagation();
    if (!onJoin) return;
    setIsJoining(true);
    await onJoin();
    setIsJoining(false);
  }

  return (
    <ButtonBase onClick={onOpen} sx={{ display: 'block', width: '100%', textAlign: 'left', borderRadius: '1rem' }}>
      <Paper
        sx={{
          p: '1.25rem 1.5rem',
          borderRadius: '1rem',
          border: '1px solid rgba(242,171,164,0.4)',
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          width: '100%',
          '&:hover': { borderColor: 'rgba(232,135,122,0.7)' },
        }}
      >
        <Box
          sx={{
            width: 44, height: 44, borderRadius: '0.75rem', flexShrink: 0,
            background: 'rgba(232,135,122,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <TrophyIcon style={{ width: '1.5rem', height: '1.5rem', color: '#e8877a' }} />
        </Box>

        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Typography sx={{ fontWeight: 700, fontSize: '1rem' }}>{league.title}</Typography>
            {isOwner && <Chip label="Owner" size="small" sx={{ height: 20, fontSize: '0.65rem' }} />}
            {league.visibility === LeagueVisibility.Private && (
              <Chip label="Private" size="small" variant="outlined" sx={{ height: 20, fontSize: '0.65rem' }} />
            )}
          </Box>
          {league.description && (
            <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary', mt: 0.25 }} noWrap>
              {league.description}
            </Typography>
          )}
          <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary', mt: 0.25 }}>
            {league.memberCount} member{league.memberCount === 1 ? '' : 's'}
          </Typography>
        </Box>

        {!isMember && onJoin && (
          <Button
            size="small"
            variant="outlined"
            onClick={handleJoin}
            disabled={isJoining}
            startIcon={isJoining ? <CircularProgress size={14} /> : undefined}
            sx={{ flexShrink: 0 }}
          >
            Join
          </Button>
        )}
      </Paper>
    </ButtonBase>
  );
}
