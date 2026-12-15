import { at, pd } from '@/data/demoClock'
import { useParams, Link } from 'react-router-dom'
import { useState } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Dialog } from '@/components/ui/dialog'
import { SearchableCombobox } from '@/components/ui/SearchableCombobox'
import { StatusBadge } from '@/components/common/StatusBadge'
import { DimensionBadge } from '@/components/common/DimensionBadge'
import { PageHeader } from '@/components/common/PageHeader'
import { mockIssues, mockUsers } from '@/data/mockData'
import { formatDateTime } from '@/lib/utils'
import { cn } from '@/lib/utils'
import {
  CheckCircle, Clock, MessageSquare, UserPlus, RotateCcw,
  XCircle, Send, AlertTriangle, Database, BookOpen,
} from 'lucide-react'
import { InfoTooltip } from '@/components/common/InfoTooltip'

const ROLE_LABEL: Record<string, string> = {
  admin: 'Quản trị viên',
  data_steward: 'Data Steward',
  analyst: 'Phân tích viên',
  viewer: 'Người xem',
}

const EVENT_ICONS: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  created: { icon: AlertTriangle, color: 'text-blue-600', bg: 'bg-blue-100' },
  assigned: { icon: UserPlus, color: 'text-purple-600', bg: 'bg-purple-100' },
  status_changed: { icon: RotateCcw, color: 'text-amber-600', bg: 'bg-amber-100' },
  comment: { icon: MessageSquare, color: 'text-gray-600', bg: 'bg-gray-100' },
  resolved: { icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-100' },
}

// Bản ghi mẫu vi phạm; số thuê bao lưu dạng mã hoá SHA-256, hiển thị rút gọn
const SAMPLE_DATA: Record<string, { columns: string[]; rows: string[][] }> = {
  completeness: {
    columns: ['payment_id', 'PARTITION_SOURCE', 'service_code', 'msisdn', 'customer_code_vt'],
    rows: [
      ['7519204417', 'ETC', 'ETC_TOLL', '3c99773fc4…94388d', 'NULL'],
      ['7519388052', 'KPP', 'TOPUP_MOBILE', 'da5974a16b…31def4', 'NULL'],
      ['7520016933', 'ETC', 'ETC_TOLL', '1e0c649012…d25744', 'NULL'],
    ]
  },
  validity: {
    columns: ['payment_id', 'PARTITION_SOURCE', 'msisdn', 'DO_DAI', 'LY_DO'],
    rows: [
      ['7518877120', 'KPP', '(chưa mã hoá — đã ẩn)', '11', 'Chưa qua bước mã hoá'],
      ['7519012548', 'KPP', ' 7f41c0a9e2…b5d903', '65', 'Có khoảng trắng đầu chuỗi'],
      ['7520440871', 'BCCS', '9B2E60D4F1…0A7C3E', '64', 'Có chữ in hoa trong chuỗi hex'],
    ]
  },
  consistency: {
    columns: ['payment_id', 'trans_amount', 'customer_fee', 'voucher_amount', 'final_amount', 'CHENH_LECH'],
    rows: [
      ['7517650218', '200000', '0', '20000', '190000', '+10000'],
      ['7518129904', '500000', '1100', '50000', '476100', '+25000'],
      ['7518733461', '100000', '0', '15000', '92500', '+7500'],
    ]
  },
  uniqueness: {
    columns: ['request_id', 'trans_type', 'request_date', 'SO_LAN'],
    rows: [
      ['GW4518820193', 'REVERT', at(24, '10:14:22'), '2'],
      ['GW4519003317', 'REVERT', at(24, '13:51:07'), '2'],
    ]
  },
  accuracy: {
    columns: ['PROCESS_CODE', 'SL_GD_GW', 'TONG_TIEN_GW', 'SL_GD_L2', 'TONG_TIEN_L2', 'CHENH_LECH_TIEN'],
    rows: [
      ['410000', '412.805', '1.284.517.300.000', '411.932', '1.282.617.700.000', '1.899.600.000'],
      ['400000', '1.106.274', '903.882.100.000', '1.106.274', '903.882.100.000', '0'],
    ]
  },
  timeliness: {
    columns: ['PARTITION_DATE', 'GIO_SAN_SANG', 'SLA', 'TRE_HAN'],
    rows: [
      [pd(1), '06:34:12', '05:30:00', '64 phút'],
      [pd(9), '05:58:40', '05:30:00', '28 phút'],
      [pd(17), '06:11:05', '05:30:00', '41 phút'],
    ]
  },
}

export function IssueDetail() {
  const { id } = useParams()
  const baseIssue = mockIssues.find(i => i.id === id) ?? mockIssues[0]
  const [comment, setComment] = useState('')
  const [assignee, setAssignee] = useState(baseIssue.assignedTo || '')
  const [status, setStatus] = useState(baseIssue.status)
  const [timeline, setTimeline] = useState(baseIssue.timeline)
  const [confirmClose, setConfirmClose] = useState(false)
  const issue = { ...baseIssue, assignedTo: assignee || undefined, status }

  const sampleData = SAMPLE_DATA[issue.dimension] ?? SAMPLE_DATA.validity

  const handleComment = () => {
    if (!comment.trim()) return
    setTimeline(prev => [...prev, {
      id: `e-${Date.now()}`, type: 'comment', user: 'Lương Đức Toàn',
      content: comment, timestamp: new Date().toISOString()
    }])
    setComment('')
  }

  const handleUpdate = () => {
    const now = new Date().toISOString()
    const events: typeof timeline = []
    if (assignee !== baseIssue.assignedTo) {
      events.push({ id: `e-${Date.now()}a`, type: 'assigned', user: 'Lương Đức Toàn', content: assignee ? `Gán cho ${assignee}` : 'Bỏ phân công', timestamp: now })
    }
    if (status !== baseIssue.status) {
      events.push({ id: `e-${Date.now()}s`, type: 'status_changed', user: 'Lương Đức Toàn', content: `Chuyển trạng thái sang "${status}"`, timestamp: now })
    }
    if (events.length > 0) setTimeline(prev => [...prev, ...events])
  }

  const handleCloseIssue = () => {
    setStatus('closed')
    setTimeline(prev => [...prev, {
      id: `e-${Date.now()}`, type: 'resolved', user: 'Lương Đức Toàn',
      content: 'Đóng vấn đề', timestamp: new Date().toISOString()
    }])
    setConfirmClose(false)
  }

  return (
    <div>
      <PageHeader
        title={issue.title}
        breadcrumbs={[{ label: 'Vấn đề & Sự cố', href: '/issues' }, { label: issue.id.toUpperCase() }]}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status={issue.severity} />
            <StatusBadge status={status} />
            <Button
              variant="destructive"
              size="sm"
              disabled={status === 'closed'}
              onClick={() => setConfirmClose(true)}
            >
              <XCircle className="h-4 w-4 mr-1" />Đóng vấn đề
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-3 gap-6">
        {/* Left - 2/3 */}
        <div className="col-span-2 space-y-5">

          {/* Detail info */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Thông tin chi tiết</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm mb-4">
                <div className="flex gap-2"><span className="text-gray-500 w-36 shrink-0">Mã vấn đề:</span><span className="font-mono font-medium">{issue.id.toUpperCase()}</span></div>
                <div className="flex gap-2"><span className="text-gray-500 w-36 shrink-0">Phát hiện lúc:</span><span>{formatDateTime(issue.detectedAt)}</span></div>
                <div className="flex gap-2"><span className="text-gray-500 w-36 shrink-0">Bảng dữ liệu:</span>
                  <span className="flex items-center gap-1.5"><Database className="h-3.5 w-3.5 text-gray-400" />{issue.tableName}</span>
                </div>
                <div className="flex gap-2"><span className="text-gray-500 w-36 shrink-0">Chiều dữ liệu:</span><DimensionBadge dimension={issue.dimension} /></div>
                {issue.ruleName && (
                  <div className="flex gap-2"><span className="text-gray-500 w-36 shrink-0">Quy tắc vi phạm:</span>
                    <span className="flex items-center gap-1.5"><BookOpen className="h-3.5 w-3.5 text-gray-400" />{issue.ruleName}</span>
                  </div>
                )}
                <div className="flex gap-2"><span className="text-gray-500 w-36 shrink-0">Mức độ:</span><StatusBadge status={issue.severity} /></div>
              </div>
              <div className="border-t pt-3">
                <p className="text-sm text-gray-500 mb-1 font-medium inline-flex items-center gap-1">Mô tả vấn đề: <InfoTooltip text="Được tự động sinh khi rule fail. Mô tả chi tiết vi phạm: bảng nào, cột nào, bao nhiêu % bản ghi vi phạm. Không cần nhập tay." /></p>
                <p className="text-sm text-gray-700">{issue.description}</p>
              </div>
            </CardContent>
          </Card>

          {/* Sample data */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Dữ liệu mẫu vi phạm</CardTitle>
              <p className="text-xs text-gray-500">Hiển thị một số bản ghi tiêu biểu có vấn đề</p>
            </CardHeader>
            <CardContent className="p-0">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>{sampleData.columns.map(col => (
                    <th key={col} className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide font-mono">{col}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {sampleData.rows.map((row, i) => (
                    <tr key={i} className="border-b border-gray-100 hover:bg-red-50">
                      {row.map((cell, j) => (
                        <td key={j} className={cn('px-4 py-2.5 font-mono text-xs', cell === 'NULL' ? 'text-red-500 font-bold' : cell === 'Không' ? 'text-red-600' : 'text-gray-700')}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          {/* Timeline */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Dòng thời gian xử lý</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {timeline.map((event, idx) => {
                  const { icon: Icon, color, bg } = EVENT_ICONS[event.type] ?? EVENT_ICONS.comment
                  return (
                    <div key={event.id} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <div className={cn('h-8 w-8 rounded-full flex items-center justify-center shrink-0', bg)}>
                          <Icon className={cn('h-4 w-4', color)} />
                        </div>
                        {idx < timeline.length - 1 && <div className="w-0.5 flex-1 bg-gray-200 mt-1 mb-0" style={{ minHeight: '16px' }} />}
                      </div>
                      <div className="pb-3 flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-gray-800">{event.user}</span>
                          <span className="text-xs text-gray-400">{formatDateTime(event.timestamp)}</span>
                        </div>
                        <p className="text-sm text-gray-600 mt-0.5">{event.content}</p>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Comment box */}
              <div className="border-t mt-2 pt-4">
                <Textarea
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  placeholder="Thêm bình luận hoặc ghi chú xử lý..."
                  rows={3}
                  className="mb-2"
                />
                <div className="flex justify-end">
                  <Button onClick={handleComment} disabled={!comment.trim()} size="sm">
                    <Send className="h-3.5 w-3.5 mr-1.5" />Gửi bình luận
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right - 1/3 */}
        <div className="space-y-4">
          {/* Assignment */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Phân công & Ưu tiên</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label className="text-xs">Gán cho</Label>
                <div className="mt-1">
                  <SearchableCombobox
                    value={assignee || null}
                    onChange={v => setAssignee(v)}
                    items={[
                      { value: '', label: 'Chưa gán', group: '' },
                      ...mockUsers
                        .filter(u => u.role !== 'viewer')
                        .map(u => ({
                          value: u.name,
                          label: u.name,
                          group: ROLE_LABEL[u.role] ?? u.role,
                          description: u.email,
                        })),
                    ]}
                    placeholder="Chưa gán"
                    searchPlaceholder="Tìm người dùng..."
                    allowClear
                  />
                </div>
              </div>
              <div>
                <Label className="text-xs">Mức độ ưu tiên</Label>
                <Select className="mt-1" value={issue.severity}>
                  <option value="critical">Nghiêm trọng</option>
                  <option value="high">Cao</option>
                  <option value="medium">Trung bình</option>
                  <option value="low">Thấp</option>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Trạng thái</Label>
                <Select className="mt-1" value={status} onChange={e => setStatus(e.target.value as any)}>
                  <option value="new">Mới</option>
                  <option value="assigned">Đã gán</option>
                  <option value="in_progress">Đang xử lý</option>
                  <option value="pending_review">Chờ xét duyệt</option>
                  <option value="resolved">Đã giải quyết</option>
                  <option value="closed">Đóng</option>
                </Select>
              </div>
              <Button className="w-full" size="sm" onClick={handleUpdate}>Cập nhật</Button>
            </CardContent>
          </Card>

          {/* Timeline summary */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Thông tin thời gian</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Phát hiện:</span>
                <span className="text-xs">{formatDateTime(issue.detectedAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Cập nhật cuối:</span>
                <span className="text-xs">{formatDateTime(timeline[timeline.length - 1]?.timestamp)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Giải quyết:</span>
                {issue.resolvedAt
                  ? <span className="text-xs text-green-600">{formatDateTime(issue.resolvedAt)}</span>
                  : <span className="text-xs text-gray-400 italic">Chưa giải quyết</span>}
              </div>
              {issue.resolvedAt && (
                <div className="flex justify-between border-t pt-2">
                  <span className="text-gray-500">Thời gian XL:</span>
                  <span className="text-xs font-medium">
                    {Math.round((new Date(issue.resolvedAt).getTime() - new Date(issue.detectedAt).getTime()) / 3600000)} giờ
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Related rule */}
          {issue.ruleName && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Quy tắc liên quan</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-start gap-2">
                  <BookOpen className="h-4 w-4 text-gray-400 mt-0.5 shrink-0" />
                  <div>
                    <Link to="/rules" className="text-sm text-blue-600 hover:underline font-medium">{issue.ruleName}</Link>
                    <div className="mt-1"><DimensionBadge dimension={issue.dimension} /></div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* SLA info */}
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="pt-4">
              <div className="flex items-start gap-2">
                <Clock className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-amber-800">SLA: 24 giờ (Nghiêm trọng)</p>
                  <p className="text-xs text-amber-600 mt-0.5">
                    {issue.resolvedAt ? 'Vấn đề đã được xử lý' : 'Cần xử lý trước ' + formatDateTime(new Date(new Date(issue.detectedAt).getTime() + 86400000).toISOString())}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Confirm close dialog */}
      <Dialog open={confirmClose} onClose={() => setConfirmClose(false)} title="Đóng vấn đề" size="sm">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-full bg-red-50 flex items-center justify-center shrink-0">
            <XCircle className="h-5 w-5 text-red-500" />
          </div>
          <div>
            <p className="text-sm text-gray-700">Bạn có chắc muốn đóng vấn đề này?</p>
            <p className="font-semibold text-gray-900 mt-0.5">{issue.title}</p>
            <p className="text-xs text-gray-500 mt-1">Trạng thái sẽ chuyển sang "Đóng". Hành động có thể xem lại nhưng không nên hoàn tác.</p>
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-gray-100">
          <Button variant="outline" onClick={() => setConfirmClose(false)}>Hủy</Button>
          <Button className="bg-red-600 hover:bg-red-700 text-white" onClick={handleCloseIssue}>Xác nhận đóng</Button>
        </div>
      </Dialog>
    </div>
  )
}
