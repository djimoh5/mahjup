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
import { LeagueVisibility, LeagueSessionPermission } from '../../model/league.model';
import type { League } from '../../model/league.model';
import { leagueService } from '../services/league.service';
import LeagueOptions from './LeagueOptions';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (league: League) => void;
}

export default function CreateLeagueDialog({ open, onClose, onCreated }: Props) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState(LeagueVisibility.Public);
  const [sessionPermission, setSessionPermission] = useState(LeagueSessionPermission.OwnerOnly);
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
    if (!title.trim() || isSaving) return;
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
      <DialogTitle>New League</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            label="League name"
            placeholder="e.g. Tuesday Mahj Group"
            value={title}
            onChange={e => setTitle(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleCreate(); }}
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
          <LeagueOptions
            visibility={visibility}
            onVisibilityChange={setVisibility}
            sessionPermission={sessionPermission}
            onSessionPermissionChange={setSessionPermission}
          />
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
