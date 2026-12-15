import { CardContent } from "@/components/ui/card";

type ViewLogProps = {
  data: {
    user?: { full_name: string };
    ip_address?: string;
    description?: string;
    user_agent?: string;
    action_type_display?: string;
    metadata?: {
      model?: string;
    };
    content_type?: string;
  };
};

const InfoRow = ({ label, value }: { label: string; value?: string }) => (
  <div className='flex py-1'>
    <div className='w-1/3'>
      <p className='text-[12px] font-bold text-gray-700'>{label}</p>
    </div>
    <div className='w-2/3'>
      <p className='text-[12px] text-gray-800'>{value || "—"}</p>
    </div>
  </div>
);

const ViewLog = ({ data }: ViewLogProps) => {
  const fields = [
    { label: "User", value: data?.user?.full_name },
    { label: "IP Address", value: data?.ip_address },
    { label: "Description", value: data?.description },
    { label: "User Agent", value: data?.user_agent },
    { label: "Action Type", value: data?.action_type_display },
    { label: "Record", value: (data as any)?.record_type ?? data?.metadata?.model },
    { label: "Content Type", value: data?.content_type },
  ];

  // what an update changed, field by field (recorded from 15 Dec 2026 onwards)
  const changes: { field: string; before: string; after: string }[] = (data as any)?.metadata?.changes || [];

  return (
    <CardContent>
      {fields.map(({ label, value }) => (
        <InfoRow key={label} label={label} value={value} />
      ))}
      {changes.length > 0 && (
        <div className='mt-4'>
          <p className='text-[12px] font-bold text-gray-700 mb-2'>What changed</p>
          <table className='w-full text-[12px] border border-gray-200'>
            <thead className='bg-gray-50'>
              <tr>
                <th className='text-left p-2 border-b'>Field</th>
                <th className='text-left p-2 border-b'>Before</th>
                <th className='text-left p-2 border-b'>After</th>
              </tr>
            </thead>
            <tbody>
              {changes.map((c, i) => (
                <tr key={i} className='align-top'>
                  <td className='p-2 border-b font-medium'>{c.field}</td>
                  <td className='p-2 border-b text-gray-600 break-words'>{c.before || "—"}</td>
                  <td className='p-2 border-b text-gray-900 break-words'>{c.after || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </CardContent>
  );
};

export default ViewLog;