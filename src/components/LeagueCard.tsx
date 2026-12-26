import { useState } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import CircularProgress from '@mui/material/CircularProgress';
import { ChevronDownIcon, TrophyIcon } from './icons/Icons';
import type { League } from '../../model/league.model';

interface Props {
  league: League;
  isOwner: boolean;
  onOpen?: () => void;            // leagues you are in
  onJoin?: () => Promise<void>;   // leagues you are not in
}

export default function LeagueCard({ league, isOwner, onOpen, onJoin }: Props) {
  const [isJoining, setIsJoining] = useState(false);

  async function handleJoin() {
    if (!onJoin) return;
    setIsJoining(true);
    await onJoin();
    setIsJoining(false);
  }

  const card = (
    <Paper
      sx={{
        p: '1rem 1.25rem',
        borderRadius: '1rem',
        border: '1px solid rgba(242,171,164,0.4)',
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        width: '100%',
        ...(onOpen && { '&:hover': { borderColor: 'rgba(232,135,122,0.7)' } }),
      }}
    >
      <TrophyIcon style={{ width: '1.5rem', height: '1.5rem', color: '#e8877a', flexShrink: 0 }} />
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography sx={{ fontWeight: 700 }}>{league.title}</Typography>
        {league.description && (
          <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary' }} noWrap>{league.description}</Typography>
        )}
        <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary' }}>
          {league.memberCount} member{league.memberCount === 1 ? '' : 's'}{isOwner && ', run by you'}
        </Typography>
      </Box>
      {onJoin ? (
        <Button
          size="small"
          variant="outlined"
          onClick={handleJoin}
          disabled={isJoining}
          startIcon={isJoining ? <CircularProgress size={14} /> : undefined}
          aria-label={`Join ${league.title}`}
          sx={{ flexShrink: 0 }}
        >
          Join
        </Button>
      ) : (
        <ChevronDownIcon style={{ width: '1.125rem', height: '1.125rem', flexShrink: 0, transform: 'rotate(-90deg)', color: 'rgba(0,0,0,0.54)' }} />
      )}
    </Paper>
  );

  if (!onOpen) return card;
  return (
    <ButtonBase onClick={onOpen} sx={{ display: 'block', width: '100%', textAlign: 'left', borderRadius: '1rem' }}>
      {card}
    </ButtonBase>
  );
}
