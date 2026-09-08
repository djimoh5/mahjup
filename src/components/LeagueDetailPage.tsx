import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import TextField from '@mui/material/TextField';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Avatar from '@mui/material/Avatar';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import { leagueService, type LeagueMember, type LeagueAddRequestView } from '../services/league.service';
import { LeagueVisibility, LeagueSessionPermission } from '../../model/league.model';
import type { League, LeagueMembership, LeagueStats } from '../../model/league.model';
import { PencilIcon, TrashIcon, CheckCircleIcon } from './icons/Icons';

function displayName(u?: { username: string; firstName?: string; lastName?: string }): string {
  if (!u) return 'a member';
  if (u.firstName || u.lastName) return [u.firstName, u.lastName].filter(Boolean).join(' ');
  return u.username;
}

interface Props {
  leagueId: string;
  currentUserOid: string;
  onBack: () => void;
  onLeagueDeleted: () => void;
  onLeagueLeft: () => void;
}

type DetailTab = 'members' | 'requests' | 'stats';

const PERMISSION_LABEL: Record<LeagueSessionPermission, string> = {
  [LeagueSessionPermission.OwnerOnly]: 'Owner only',
  [LeagueSessionPermission.RequiresApproval]: 'Needs approval',
  [LeagueSessionPermission.Open]: 'Open to all members',
};

export default function LeagueDetailPage({ leagueId, currentUserOid, onBack, onLeagueDeleted, onLeagueLeft }: Props) {
  const [league, setLeague] = useState<League | null>(null);
  const [membership, setMembership] = useState<LeagueMembership | null>(null);
  const [members, setMembers] = useState<LeagueMember[]>([]);
  const [stats, setStats] = useState<LeagueStats | null>(null);
  const [requests, setRequests] = useState<LeagueAddRequestView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<DetailTab>('members');

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteError, setInviteError] = useState('');
  const [inviteSuccess, setInviteSuccess] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editVisibility, setEditVisibility] = useState<LeagueVisibility>(LeagueVisibility.Public);
  const [editPermission, setEditPermission] = useState<LeagueSessionPermission>(LeagueSessionPermission.OwnerOnly);
  const [savingEdit, setSavingEdit] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  const isOwner = !!league && league.ownerId === currentUserOid;

  async function load() {
    setLoading(true);
    setError('');
    const [{ league: fetchedLeague, membership: fetchedMembership, error: leagueErr }, { members: fetchedMembers }] = await Promise.all([
      leagueService.getLeague(leagueId),
      leagueService.getMembers(leagueId),
    ]);
    if (!fetchedLeague) {
      setError(leagueErr ?? 'Failed to load league');
      setLoading(false);
      return;
    }
    setLeague(fetchedLeague);
    setMembership(fetchedMembership);
    setMembers(fetchedMembers);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [leagueId]);

  useEffect(() => {
    if (!league || !isOwner) return;
    if (tab === 'stats') {
      leagueService.getStats(leagueId).then(({ stats }) => setStats(stats));
    } else if (tab === 'requests') {
      leagueService.getRequests(leagueId).then(({ requests }) => setRequests(requests));
    }
  }, [tab, league, isOwner]);

  function handleOpenEdit() {
    if (!league) return;
    setEditTitle(league.title);
    setEditDescription(league.description ?? '');
    setEditVisibility(league.visibility);
    setEditPermission(league.sessionPermission);
    setIsEditing(true);
  }

  async function handleSaveEdit() {
    if (!league || !editTitle.trim()) return;
    setSavingEdit(true);
    const { league: updated, error: err } = await leagueService.update(league.oid, {
      title: editTitle.trim(),
      description: editDescription.trim() || undefined,
      visibility: editVisibility,
      sessionPermission: editPermission,
    });
    setSavingEdit(false);
    if (updated) {
      setLeague(updated);
      setIsEditing(false);
    } else {
      setError(err ?? 'Failed to save changes');
    }
  }

  async function handleInvite() {
    if (!league || !inviteEmail.trim()) return;
    setInviteLoading(true);
    setInviteError('');
    setInviteSuccess(false);
    const { error: err } = await leagueService.invite(league.oid, inviteEmail.trim());
    setInviteLoading(false);
    if (err) {
      setInviteError(err);
      return;
    }
    setInviteSuccess(true);
    setInviteEmail('');
  }

  async function handleDelete() {
    if (!league) return;
    setBusyAction(true);
    const { error: err } = await leagueService.remove(league.oid);
    setBusyAction(false);
    if (err) {
      setError(err);
      return;
    }
    onLeagueDeleted();
  }

  async function handleLeave() {
    if (!league) return;
    setBusyAction(true);
    const { error: err } = await leagueService.leave(league.oid);
    setBusyAction(false);
    if (err) {
      setError(err);
      return;
    }
    onLeagueLeft();
  }

  async function handleApprove(requestId: string) {
    if (!league) return;
    await leagueService.approveRequest(league.oid, requestId);
    const { requests: fresh } = await leagueService.getRequests(league.oid);
    setRequests(fresh);
  }

  async function handleReject(requestId: string) {
    if (!league) return;
    await leagueService.rejectRequest(league.oid, requestId);
    const { requests: fresh } = await leagueService.getRequests(league.oid);
    setRequests(fresh);
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress size={32} />
      </Box>
    );
  }

  if (!league) {
    return (
      <Stack spacing={2}>
        <Alert severity="error">{error || 'League not found'}</Alert>
        <Button onClick={onBack} sx={{ alignSelf: 'flex-start' }}>Back to Leagues</Button>
      </Stack>
    );
  }

  return (
    <Box>
      <Button onClick={onBack} sx={{ mb: 2, textTransform: 'none' }}>&larr; Back to Leagues</Button>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper sx={{ p: '1.5rem', borderRadius: '1rem', border: '1px solid rgba(242,171,164,0.4)', mb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2 }}>
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>{league.title}</Typography>
              {isOwner && <Chip label="Owner" size="small" />}
              <Chip label={league.visibility === LeagueVisibility.Private ? 'Private' : 'Public'} size="small" variant="outlined" />
            </Box>
            {league.description && (
              <Typography sx={{ color: 'text.secondary', mt: 0.5 }}>{league.description}</Typography>
            )}
            <Typography sx={{ fontSize: '0.8125rem', color: 'text.secondary', mt: 1 }}>
              {league.memberCount} member{league.memberCount === 1 ? '' : 's'} &bull; Adding sessions: {PERMISSION_LABEL[league.sessionPermission]}
            </Typography>
          </Box>
          {isOwner && (
            <Stack direction="row" spacing={1}>
              <IconButton size="small" onClick={handleOpenEdit}><PencilIcon style={{ width: 18, height: 18 }} /></IconButton>
              <IconButton size="small" onClick={() => setConfirmDelete(true)} sx={{ color: 'error.main' }}>
                <TrashIcon style={{ width: 18, height: 18 }} />
              </IconButton>
            </Stack>
          )}
        </Box>

        {isOwner && (
          <>
            <Divider sx={{ my: 2 }} />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
              <Box>
                <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>Join code</Typography>
                <Typography sx={{ fontWeight: 700, letterSpacing: '0.1em', fontFamily: 'monospace' }}>{league.joinCode}</Typography>
              </Box>
              <Box sx={{ flexGrow: 1, display: 'flex', gap: 1, width: '100%' }}>
                <TextField
                  size="small"
                  placeholder="Invite by email"
                  value={inviteEmail}
                  onChange={e => setInviteEmail(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleInvite(); }}
                  fullWidth
                />
                <Button
                  variant="outlined"
                  onClick={handleInvite}
                  disabled={inviteLoading || !inviteEmail.trim()}
                  sx={{ flexShrink: 0 }}
                >
                  {inviteLoading ? <CircularProgress size={16} /> : 'Invite'}
                </Button>
              </Box>
            </Stack>
            {inviteError && <Alert severity="error" sx={{ mt: 1 }}>{inviteError}</Alert>}
            {inviteSuccess && <Alert severity="success" sx={{ mt: 1 }}>Invite sent!</Alert>}
          </>
        )}

        {!isOwner && membership && (
          <>
            <Divider sx={{ my: 2 }} />
            <Button color="error" variant="outlined" size="small" onClick={handleLeave} disabled={busyAction}>
              Leave League
            </Button>
          </>
        )}
      </Paper>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label="Members" value="members" />
        {isOwner && <Tab label="Pending Requests" value="requests" />}
        {isOwner && <Tab label="Statistics" value="stats" />}
      </Tabs>

      {tab === 'members' && (
        <Stack spacing={1}>
          {members.map(m => (
            <Paper key={m.oid} sx={{ p: 1.5, display: 'flex', alignItems: 'center', gap: 1.5, borderRadius: '0.75rem' }}>
              <Avatar sx={{ width: 32, height: 32, fontSize: '0.8125rem' }}>
                {displayName(m)[0]?.toUpperCase() ?? '?'}
              </Avatar>
              <Typography sx={{ flexGrow: 1 }}>{displayName(m)}</Typography>
              {m.role === 'owner' && <Chip label="Owner" size="small" />}
            </Paper>
          ))}
        </Stack>
      )}

      {tab === 'requests' && isOwner && (
        <Stack spacing={1}>
          {requests.length === 0 && (
            <Typography sx={{ color: 'text.secondary', fontSize: '0.875rem' }}>No pending requests.</Typography>
          )}
          {requests.map(r => (
            <Paper key={r.request.oid} sx={{ p: 1.5, display: 'flex', alignItems: 'center', gap: 1.5, borderRadius: '0.75rem' }}>
              <Box sx={{ flexGrow: 1 }}>
                <Typography sx={{ fontWeight: 600 }}>{r.session?.title || r.session?.dateTime || 'Session'}</Typography>
                <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
                  Requested by {displayName(r.requestedByUser)}
                </Typography>
              </Box>
              <Button size="small" onClick={() => handleApprove(r.request.oid)} startIcon={<CheckCircleIcon style={{ width: 16, height: 16 }} />}>
                Approve
              </Button>
              <Button size="small" color="error" onClick={() => handleReject(r.request.oid)}>Reject</Button>
            </Paper>
          ))}
        </Stack>
      )}

      {tab === 'stats' && isOwner && (
        <Paper sx={{ borderRadius: '1rem', overflow: 'hidden' }}>
          {!stats ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress size={24} /></Box>
          ) : (
            <>
              <Box sx={{ p: 2, display: 'flex', gap: 3 }}>
                <Typography sx={{ fontSize: '0.875rem' }}><strong>{stats.sessionCount}</strong> sessions</Typography>
                <Typography sx={{ fontSize: '0.875rem' }}><strong>{stats.gameCount}</strong> games</Typography>
              </Box>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Player</TableCell>
                    <TableCell align="right">Games</TableCell>
                    <TableCell align="right">Wins</TableCell>
                    <TableCell align="right">Win Rate</TableCell>
                    <TableCell align="right">Avg Win Points</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {stats.members.map(m => (
                    <TableRow key={m.userId}>
                      <TableCell>{m.firstName || m.lastName ? `${m.firstName ?? ''} ${m.lastName ?? ''}`.trim() : m.username}</TableCell>
                      <TableCell align="right">{m.gamesPlayed}</TableCell>
                      <TableCell align="right">{m.wins}</TableCell>
                      <TableCell align="right">{m.winRate}%</TableCell>
                      <TableCell align="right">{m.avgWinPoints}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </Paper>
      )}

      {/* Edit dialog */}
      <Dialog open={isEditing} onClose={() => setIsEditing(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Edit League</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <TextField label="Title" value={editTitle} onChange={e => setEditTitle(e.target.value)} fullWidth />
            <TextField label="Description" value={editDescription} onChange={e => setEditDescription(e.target.value)} fullWidth multiline minRows={2} />
            <ToggleButtonGroup value={editVisibility} exclusive onChange={(_, v) => v && setEditVisibility(v)} fullWidth size="small">
              <ToggleButton value={LeagueVisibility.Public}>Public</ToggleButton>
              <ToggleButton value={LeagueVisibility.Private}>Private</ToggleButton>
            </ToggleButtonGroup>
            <ToggleButtonGroup value={editPermission} exclusive onChange={(_, v) => v && setEditPermission(v)} orientation="vertical" fullWidth size="small">
              <ToggleButton value={LeagueSessionPermission.OwnerOnly} sx={{ textTransform: 'none' }}>Owner only</ToggleButton>
              <ToggleButton value={LeagueSessionPermission.RequiresApproval} sx={{ textTransform: 'none' }}>Needs approval</ToggleButton>
              <ToggleButton value={LeagueSessionPermission.Open} sx={{ textTransform: 'none' }}>Open to all members</ToggleButton>
            </ToggleButtonGroup>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsEditing(false)} disabled={savingEdit}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveEdit} disabled={savingEdit || !editTitle.trim()}>
            {savingEdit ? <CircularProgress size={16} /> : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete confirm */}
      <Dialog open={confirmDelete} onClose={() => setConfirmDelete(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Delete League?</DialogTitle>
        <DialogContent>
          <Typography>This removes the league and all memberships. Sessions already logged are kept but unlinked from the league. This can't be undone.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDelete(false)} disabled={busyAction}>Cancel</Button>
          <Button color="error" variant="contained" onClick={handleDelete} disabled={busyAction}>Delete</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
