import { Briefcase } from 'lucide-react';import { Icon } from "@iconify/react";
import Card from "@/components/Card";
import { Badge } from "@/components/ui/badge";
import { ISolicitationRFQData } from "@/features/procurement/types/solicitation";
import { cn } from "@/lib/utils";

const DetailsContent = (props: ISolicitationRFQData) => {
  const {
    title,
    status,
    tender_type,
    background,
    rfq_id,
    solicitation_items,
    opening_date,
    closing_date,
  } = props;
  // the terms of reference saved with the RFP (scope, objectives, deliverables, criteria, documents)
  const tor: any = (props as any).project_details || {};
  const techWeight = (props as any).technical_weight;
  const finWeight = (props as any).financial_weight;
  const pct = (v: any) => (v === null || v === undefined || v === "" ? "" : `${Number(v)}%`);
  const docs: { title: string; description?: string }[] = Array.isArray(tor.required_documents) ? tor.required_documents : [];

  // Enhanced Debug: Log the items data

  // Check if items exist in other possible field names

  // Deep inspection of first item
  if (solicitation_items && solicitation_items.length > 0) {
  }

  return (
    <div className='p-5'>
      <Card className='space-y-8 p-10'>
        <h2 className='font-semibold text-lg'>{title}</h2>

        <h4 className='text-blue-600 text-base font-medium'>
          Service Request for Proposal&nbsp;
          <Badge
            className={cn(
              status === "OPEN" && "bg-green-200 text-green-800",
              status === "CLOSED" && "bg-red-200 text-red-800",
              status === "Pending" && "bg-yellow-200 text-yellow-800"
            )}
          >
            {status}
          </Badge>
        </h4>

        <div className='flex items-center gap-10'>
          <div className='flex gap-3 items-center'>
            <Icon icon='ooui:reference' fontSize={18} />
            <h6>{rfq_id}</h6>
          </div>
          {/* <div className='flex gap-3 items-center'>
            <Icon icon='iconamoon:location-pin-duotone' fontSize={18} />
            <h6>HEAD OFFICE ABUJA</h6>
          </div> */}
          <div className='flex gap-3 items-center'>
            <Icon icon='solar:case-minimalistic-bold-duotone' fontSize={18} />
            <h6>{tender_type}</h6>
          </div>
        </div>

        <div className='space-y-4'>
          <h2 className='font-medium text-base'>Background</h2>
          <h4 className=' text-gray-500'>{background}</h4>
        </div>

        {/* Service Requirements Section */}
        <div className='space-y-6'>
          <h2 className='font-medium text-blue-600 text-lg'>Service Requirements</h2>

          <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
            <Card className='p-6 border-blue-200'>
              <div className='space-y-3'>
                <h3 className='font-semibold text-gray-800 flex items-center gap-2'>
                  <Icon icon='carbon:service-desk' className='text-blue-500' />
                  Project Scope
                </h3>
                <p className='text-gray-600 text-sm whitespace-pre-line'>{tor.scope || ''}</p>
                {tor.objectives && (<><h4 className='font-medium text-gray-700 text-sm'>Objectives</h4><p className='text-gray-600 text-sm whitespace-pre-line'>{tor.objectives}</p></>)}
                {tor.deliverables && (<><h4 className='font-medium text-gray-700 text-sm'>Expected deliverables</h4><p className='text-gray-600 text-sm whitespace-pre-line'>{tor.deliverables}</p></>)}
                {tor.technical_requirements && (<><h4 className='font-medium text-gray-700 text-sm'>Technical requirements</h4><p className='text-gray-600 text-sm whitespace-pre-line'>{tor.technical_requirements}</p></>)}
              </div>
            </Card>

            <Card className='p-6 border-blue-200'>
              <div className='space-y-3'>
                <h3 className='font-semibold text-gray-800 flex items-center gap-2'>
                  <Icon icon='carbon:time' className='text-blue-500' />
                  Project Timeline
                </h3>
                <div className='text-sm text-gray-600'>
                  <div><strong>Opening Date:</strong> {opening_date ? new Date(opening_date).toLocaleDateString('en-GB') : ''}</div>
                  <div><strong>Closing Date:</strong> {closing_date ? new Date(closing_date).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }) : ''}</div>
                  {tor.timeline && <div><strong>Project duration:</strong> {tor.timeline}</div>}
                  {tor.budget_range && <div><strong>Budget range:</strong> {tor.budget_range}</div>}
                </div>
              </div>
            </Card>

            <Card className='p-6 border-blue-200'>
              <div className='space-y-3'>
                <h3 className='font-semibold text-gray-800 flex items-center gap-2'>
                  <Icon icon='carbon:document' className='text-blue-500' />
                  Submission Requirements
                </h3>
                <ul className='text-sm text-gray-600 space-y-1'>
                  <li>• Technical proposal</li>
                  <li>• Financial proposal</li>
                  {docs.map((d, i) => (
                    <li key={i}>• {d.title}{d.description ? <span className='text-gray-500'> - {d.description}</span> : null}</li>
                  ))}
                </ul>
                {tor.qualification_criteria && (<><h4 className='font-medium text-gray-700 text-sm'>Qualification criteria</h4><p className='text-gray-600 text-sm whitespace-pre-line'>{tor.qualification_criteria}</p></>)}
              </div>
            </Card>

            <Card className='p-6 border-blue-200'>
              <div className='space-y-3'>
                <h3 className='font-semibold text-gray-800 flex items-center gap-2'>
                  <Icon icon='carbon:analytics' className='text-blue-500' />
                  Evaluation Criteria
                </h3>
                <div className='text-sm text-gray-600 space-y-1'>
                  <div><strong>Technical proposal:</strong> {pct(techWeight)}</div>
                  <div><strong>Financial proposal:</strong> {pct(finWeight)}</div>
                  {tor.evaluation_criteria && <p className='whitespace-pre-line pt-1'>{tor.evaluation_criteria}</p>}
                </div>
              </div>
            </Card>
          </div>
        </div>

        {/* Service Specifications */}
        {solicitation_items && solicitation_items.length > 0 && (
          <div className='space-y-4'>
            <h2 className='font-medium text-blue-600 text-lg'>Service Specifications</h2>
            <div className='space-y-3'>
              {solicitation_items.map((item, index) => (
                <Card key={item?.id || index} className='p-4 border-blue-100'>
                  <div className='space-y-2'>
                    <h4 className='font-semibold text-gray-800'>{item?.item_detail?.name || `Service Specification ${index + 1}`}</h4>
                    <p className='text-gray-600 text-sm'>{item?.item_detail?.description || item?.specification || 'Service specification details'}</p>
                    {item?.quantity && (
                      <div className='text-xs text-blue-600'>
                        <strong>Required Quantity/Duration:</strong> {item.quantity} {item?.item_detail?.uom || 'units'}
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

export default DetailsContent;
