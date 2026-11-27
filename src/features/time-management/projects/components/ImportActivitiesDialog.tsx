'use client';

/** Import a project's activity list (see utils/parseActivityList for the format). */

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { AhniLocation, ImportRow, useImportActivities } from '../../shared/api/timeProjects';
import { guessLocation, parseActivityList } from '../utils/parseActivityList';

const ALL = '__all__';
export function ImportActivitiesDialog({
  open,
  onClose,
  projectId,
  projectTitle,
  projectCode,
  locations,
}: {
  open: boolean;
  onClose: () => void;
  projectId: string;
  projectTitle: string;
  projectCode: string;
  locations: AhniLocation[];
}) {
  const [text, setText] = useState('');
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const importer = useImportActivities();
  const parsed = useMemo(() => parseActivityList(text), [text]);

  // Location for a group: what HR chose, else the best guess.
  const locationFor = (group: string) =>
    mapping[group] ?? guessLocation(group, locations) ?? ALL;
  const usable = locations.filter(l => !l.name.includes('(External)'));

  const close = () => {
    setText('');
    setMapping({});
    onClose();
  };

  const submit = () => {
    const rows: ImportRow[] = parsed.activities.map(a => {
      const loc = locationFor(a.group);
      return { group: a.group, name: a.name, location: loc === ALL ? null : loc };
    });
    importer.mutate({ project: projectId, rows }, { onSuccess: close });
  };

  return (
    <Dialog open={open} onOpenChange={o => !o && close()}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Import Activities</DialogTitle>
          <DialogDescription>
            Paste {projectTitle}&apos;s activity list, one per line, as{' '}
            <code className="rounded bg-gray-100 px-1">Project:Group:Activity</code> (the NAME column from the
            accounting system). Headings are skipped and activities already on the project are left alone.
          </DialogDescription>
        </DialogHeader>

        <Textarea
          rows={8}
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder={'GF NAHI-102308.003.001.003:01-GF NAHI - HQ:1\nGF NAHI-102308.003.001.003:01-GF NAHI - HQ:10\nGF NAHI-102308.003.001.003:02-GF NAHI - Anambra:1'}
          aria-label="Activity list"
          className="font-mono text-xs"
        />

        {parsed.activities.length > 0 && (
          <div className="space-y-3">
            <p className="text-sm text-gray-700">
              Found <span className="font-semibold">{parsed.activities.length}</span> activities in{' '}
              {parsed.groups.length} group{parsed.groups.length === 1 ? '' : 's'}
              {parsed.prefix && (
                <>
                  {' '}
                  for <span className="font-semibold">{parsed.prefix}</span>
                </>
              )}
              . Choose the location each group belongs to: staff at that location will see its activities.
            </p>
            {parsed.prefix && projectCode && !parsed.prefix.toLowerCase().includes(projectCode.toLowerCase()) && (
              <p className="rounded-md bg-yellow-50 px-3 py-2 text-sm text-yellow-700">
                Check this list belongs to {projectTitle} ({projectCode}): it was pasted for &ldquo;{parsed.prefix}
                &rdquo;.
              </p>
            )}
            <div className="max-h-72 overflow-y-auto rounded-lg border divide-y">
              {parsed.groups.map(g => (
                <div key={g.group || '(none)'} className="flex items-center gap-3 px-3 py-2">
                  <div className="flex-1 text-sm">
                    <p className="font-medium">{g.group || 'No group'}</p>
                    <p className="text-xs text-gray-500">
                      {g.count} activit{g.count === 1 ? 'y' : 'ies'}
                    </p>
                  </div>
                  <Select
                    value={locationFor(g.group)}
                    onValueChange={v => setMapping(m => ({ ...m, [g.group]: v }))}
                  >
                    <SelectTrigger className="w-[240px]" aria-label={`Location for ${g.group || 'no group'}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL}>All locations</SelectItem>
                      {usable.map(l => (
                        <SelectItem key={l.id} value={l.id}>
                          {l.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={close} disabled={importer.isPending}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!parsed.activities.length || importer.isPending}>
            {importer.isPending ? 'Importing...' : `Import ${parsed.activities.length || ''} Activities`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
