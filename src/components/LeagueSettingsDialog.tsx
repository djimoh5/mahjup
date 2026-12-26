import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import type { League } from '../../model/league.model';
import { leagueService } from '../services/league.service';
import LeagueOptions from './LeagueOptions';

interface Props {
  league: League;
  onClose: () => void;
  onSaved: (league: League) => void;
  onDelete: () => void;
}

/** Owner only. Mount to open, so the fields always start from the current league. */
export default function LeagueSettingsDialog({ league, onClose, onSaved, onDelete }: Props) {
  const [title, setTitle] = useState(league.title);
  const [description, setDescription] = useState(league.description ?? '');
  const [visibility, setVisibility] = useState(league.visibility);
  const [permission, setPermission] = useState(league.sessionPermission);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSave() {
    setIsSaving(true);
    setError('');
    const { league: updated, error: err } = await leagueService.update(league.oid, {
      title: title.trim(),
      description: description.trim(),
      visibility,
      sessionPermission: permission,
    });
    setIsSaving(false);
    if (updated) onSaved(updated);
    else setError(err ?? 'Failed to save changes');
  }

  return (
    <Dialog open onClose={isSaving ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>League Settings</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label="League name" value={title} onChange={e => setTitle(e.target.value)} fullWidth />
          <TextField label="Description (optional)" value={description} onChange={e => setDescription(e.target.value)} fullWidth multiline minRows={2} />
          <LeagueOptions
            visibility={visibility}
            onVisibilityChange={setVisibility}
            sessionPermission={permission}
            onSessionPermissionChange={setPermission}
          />
          <Divider />
          <Button color="error" onClick={onDelete} disabled={isSaving} sx={{ alignSelf: 'flex-start' }}>Delete League</Button>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isSaving}>Cancel</Button>
        <Button variant="contained" onClick={handleSave} disabled={isSaving || !title.trim()}>{isSaving ? 'Saving…' : 'Save'}</Button>
      </DialogActions>
    </Dialog>
  );
}
