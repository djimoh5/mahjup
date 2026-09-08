import { useState } from 'react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ListItemText from '@mui/material/ListItemText';
import CircularProgress from '@mui/material/CircularProgress';
import { TrophyIcon } from './icons/Icons';
import { LeagueSessionPermission } from '../../model/league.model';
import type { MahjSession } from '../../model/mahj-session.model';
import type { League as LeagueModel } from '../../model/league.model';

interface Props {
  session: MahjSession;
  myLeagues: LeagueModel[];
  currentUserOid: string;
  onAdd: (leagueId: string) => Promise<{ error?: string; msg?: string }>;
  onRemove: () => Promise<{ error?: string }>;
}

export default function SessionLeagueBadge({ session, myLeagues, currentUserOid, onAdd, onRemove }: Props) {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const attachedLeague = session.leagueId ? myLeagues.find(l => l.oid === session.leagueId) : undefined;

  const eligibleLeagues = myLeagues.filter(l => {
    if (l.ownerId === currentUserOid) return true;
    return l.sessionPermission === LeagueSessionPermission.RequiresApproval || l.sessionPermission === LeagueSessionPermission.Open;
  });

  if (session.leagueId) {
    const label = attachedLeague
      ? session.leagueRequestStatus === 'pending'
        ? `${attachedLeague.title} (pending)`
        : attachedLeague.title
      : 'League';

    return (
      <Chip
        icon={<TrophyIcon style={{ width: 14, height: 14 }} />}
        label={label}
        size="small"
        onDelete={session.userId === currentUserOid ? async () => { setIsBusy(true); await onRemove(); setIsBusy(false); } : undefined}
        disabled={isBusy}
        sx={{ background: 'rgba(232,135,122,0.15)' }}
      />
    );
  }

  if (session.userId !== currentUserOid || eligibleLeagues.length === 0) {
    return null;
  }

  return (
    <Box>
      <Chip
        icon={isBusy ? <CircularProgress size={12} /> : <TrophyIcon style={{ width: 14, height: 14 }} />}
        label="Add to League"
        size="small"
        variant="outlined"
        onClick={e => setAnchorEl(e.currentTarget)}
        disabled={isBusy}
      />
      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
        {eligibleLeagues.map(league => (
          <MenuItem
            key={league.oid}
            onClick={async () => {
              setAnchorEl(null);
              setIsBusy(true);
              await onAdd(league.oid);
              setIsBusy(false);
            }}
          >
            <ListItemText
              primary={league.title}
              secondary={league.sessionPermission === LeagueSessionPermission.RequiresApproval && league.ownerId !== currentUserOid ? 'Needs owner approval' : undefined}
            />
          </MenuItem>
        ))}
      </Menu>
    </Box>
  );
}
