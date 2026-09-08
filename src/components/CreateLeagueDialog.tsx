import { useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { LeagueVisibility, LeagueSessionPermission } from '../../model/league.model';
import type { League } from '../../model/league.model';
import { leagueService } from '../services/league.service';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (league: League) => void;
}

const PERMISSION_OPTIONS: { value: LeagueSessionPermission; label: string; helper: string }[] = [
  { value: LeagueSessionPermission.OwnerOnly, label: 'Owner only', helper: 'Only you can add sessions to this league.' },
  { value: LeagueSessionPermission.RequiresApproval, label: 'Needs approval', helper: 'Members can propose sessions; you approve or reject them.' },
  { value: LeagueSessionPermission.Open, label: 'Open', helper: 'Any member can add a session, no approval needed.' },
];

export default function CreateLeagueDialog({ open, onClose, onCreated }: Props) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<LeagueVisibility>(LeagueVisibility.Public);
  const [sessionPermission, setSessionPermission] = useState<LeagueSessionPermission>(LeagueSessionPermission.OwnerOnly);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  function reset() {
    setTitle('');
    setDescription('');
    setVisibility(LeagueVisibility.Public);
    setSessionPermission(LeagueSessionPermission.OwnerOnly);
    setError('');
  }

  function handleClose() {
    if (isSaving) return;
    reset();
    onClose();
  }

  async function handleCreate() {
    if (!title.trim()) return;
    setIsSaving(true);
    setError('');
    const { league, error: err } = await leagueService.create({
      title: title.trim(),
      description: description.trim() || undefined,
      visibility,
      sessionPermission,
    });
    setIsSaving(false);
    if (!league) {
      setError(err ?? 'Failed to create league');
      return;
    }
    reset();
    onCreated(league);
  }

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth>
      <DialogTitle>Create a League</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            label="League title"
            value={title}
            onChange={e => setTitle(e.target.value)}
            fullWidth
            autoFocus
          />
          <TextField
            label="Description (optional)"
            value={description}
            onChange={e => setDescription(e.target.value)}
            fullWidth
            multiline
            minRows={2}
          />
          <Stack spacing={1}>
            <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'text.secondary' }}>
              Visibility
            </Typography>
            <ToggleButtonGroup
              value={visibility}
              exclusive
              onChange={(_, v) => v && setVisibility(v)}
              fullWidth
              size="small"
            >
              <ToggleButton value={LeagueVisibility.Public}>Public</ToggleButton>
              <ToggleButton value={LeagueVisibility.Private}>Private</ToggleButton>
            </ToggleButtonGroup>
            <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
              {visibility === LeagueVisibility.Public
                ? 'Anyone can find and join this league.'
                : 'Only joinable via a join code or an email invite.'}
            </Typography>
          </Stack>
          <Stack spacing={1}>
            <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'text.secondary' }}>
              Who can add sessions
            </Typography>
            <ToggleButtonGroup
              value={sessionPermission}
              exclusive
              onChange={(_, v) => v && setSessionPermission(v)}
              orientation="vertical"
              fullWidth
              size="small"
            >
              {PERMISSION_OPTIONS.map(opt => (
                <ToggleButton key={opt.value} value={opt.value} sx={{ justifyContent: 'flex-start', textAlign: 'left', textTransform: 'none' }}>
                  <Stack>
                    <Typography sx={{ fontWeight: 600, fontSize: '0.875rem' }}>{opt.label}</Typography>
                    <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>{opt.helper}</Typography>
                  </Stack>
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={isSaving}>Cancel</Button>
        <Button
          variant="contained"
          onClick={handleCreate}
          disabled={isSaving || !title.trim()}
          startIcon={isSaving ? <CircularProgress size={16} /> : undefined}
        >
          Create League
        </Button>
      </DialogActions>
    </Dialog>
  );
}
