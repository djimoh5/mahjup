import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import { leagueService } from '../services/league.service';
import type { League } from '../../model/league.model';
import LeagueCard from './LeagueCard';
import CreateLeagueDialog from './CreateLeagueDialog';
import JoinLeagueDialog from './JoinLeagueDialog';
import LeagueDetailPage from './LeagueDetailPage';
import { PlusIcon } from './icons/Icons';

interface Props {
  currentUserOid: string;
}

type DiscoverySubTab = 'discover' | 'mine';

export default function LeaguesTab({ currentUserOid }: Props) {
  const [subTab, setSubTab] = useState<DiscoverySubTab>('mine');
  const [publicLeagues, setPublicLeagues] = useState<League[]>([]);
  const [myLeagues, setMyLeagues] = useState<League[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [selectedLeagueId, setSelectedLeagueId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError('');
    const [{ leagues: pub, error: pubErr }, { leagues: mine, error: mineErr }] = await Promise.all([
      leagueService.getPublic(),
      leagueService.getMine(),
    ]);
    setPublicLeagues(pub);
    setMyLeagues(mine);
    if (pubErr || mineErr) setError(pubErr ?? mineErr ?? '');
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  function handleCreated(league: League) {
    setCreateOpen(false);
    setMyLeagues(prev => [league, ...prev]);
    setSelectedLeagueId(league.oid);
  }

  async function handleJoinPublic(leagueId: string) {
    const { league, error } = await leagueService.joinPublic(leagueId);
    if (league) {
      setMyLeagues(prev => (prev.some(l => l.oid === league.oid) ? prev : [league, ...prev]));
      setPublicLeagues(prev => prev.map(l => (l.oid === league.oid ? league : l)));
    } else if (error) {
      setError(error);
    }
  }

  function handleJoinedByCode(league: League) {
    setJoinOpen(false);
    setMyLeagues(prev => (prev.some(l => l.oid === league.oid) ? prev : [league, ...prev]));
  }

  if (selectedLeagueId) {
    return (
      <LeagueDetailPage
        leagueId={selectedLeagueId}
        currentUserOid={currentUserOid}
        onBack={() => { setSelectedLeagueId(null); load(); }}
        onLeagueDeleted={() => { setSelectedLeagueId(null); load(); }}
        onLeagueLeft={() => { setSelectedLeagueId(null); load(); }}
      />
    );
  }

  const myLeagueIds = new Set(myLeagues.map(l => l.oid));

  return (
    <Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 2, mb: 3 }}>
        <Tabs value={subTab} onChange={(_, v) => setSubTab(v)}>
          <Tab label="My Leagues" value="mine" />
          <Tab label="Discover" value="discover" />
        </Tabs>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" onClick={() => setJoinOpen(true)}>Join by Code</Button>
          <Button variant="contained" startIcon={<PlusIcon style={{ width: '1.25rem', height: '1.25rem' }} />} onClick={() => setCreateOpen(true)}>
            Create League
          </Button>
        </Stack>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress size={32} /></Box>
      ) : subTab === 'mine' ? (
        <Stack spacing={1.5}>
          {myLeagues.length === 0 && (
            <Box sx={{ p: '2.5rem 1.5rem', textAlign: 'center', color: 'text.secondary', fontSize: '0.9375rem', background: 'rgba(255,255,255,0.88)', borderRadius: '1rem', border: '1px dashed rgba(242,171,164,0.55)' }}>
              You haven't joined or created any leagues yet.
            </Box>
          )}
          {myLeagues.map(league => (
            <LeagueCard
              key={league.oid}
              league={league}
              isMember
              isOwner={league.ownerId === currentUserOid}
              onOpen={() => setSelectedLeagueId(league.oid)}
            />
          ))}
        </Stack>
      ) : (
        <Stack spacing={1.5}>
          {publicLeagues.length === 0 && (
            <Typography sx={{ color: 'text.secondary', textAlign: 'center', py: 4 }}>No public leagues yet — be the first to create one!</Typography>
          )}
          {publicLeagues.map(league => (
            <LeagueCard
              key={league.oid}
              league={league}
              isMember={myLeagueIds.has(league.oid)}
              isOwner={league.ownerId === currentUserOid}
              onOpen={() => setSelectedLeagueId(league.oid)}
              onJoin={myLeagueIds.has(league.oid) ? undefined : () => handleJoinPublic(league.oid)}
            />
          ))}
        </Stack>
      )}

      <CreateLeagueDialog open={createOpen} onClose={() => setCreateOpen(false)} onCreated={handleCreated} />
      <JoinLeagueDialog open={joinOpen} onClose={() => setJoinOpen(false)} onJoined={handleJoinedByCode} />
    </Box>
  );
}
