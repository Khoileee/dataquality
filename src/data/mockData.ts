import type {
  DataSource, QualityRule, RuleTemplate, Schedule, Issue,
  NotificationConfig, ThresholdConfig, User, ProfilingResult, DashboardStats, PipelineJob,
  CascadeEvent, CascadeChain, CascadeConfig, ReconciliationResult, KpiPeriodResult,
  ColumnProfileTemplate, TableProfileTemplate, QualityDimension, MetricConfig, RuleResultStatus,
} from '../types'
import { at, pd, month } from './demoClock'
import { COLUMN_PROFILES, TABLE_COLUMNS, TABLE_PROFILE_ROWS } from './columnProfiles'

// ════════════════════════════════════════════════════════════════════════════
// Người dùng và nhóm
// ════════════════════════════════════════════════════════════════════════════

const TEAM = {
  BDA_TT: 'BDA - Thanh toán',
  BDA_KH: 'BDA - Khách hàng',
  DE: 'DE - Tích hợp dữ liệu',
  DA: 'DA - Báo cáo & Chỉ tiêu',
  OPS: 'DE - Vận hành nền tảng',
  KSNB: 'Kiểm soát nội bộ',
}

const OWNER = {
  HA: 'Nguyễn Thu Hà',
  DUC_ANH: 'Phạm Đức Anh',
  NAM: 'Lê Hoàng Nam',
  ANH: 'Trần Ngọc Ánh',
  HUY: 'Vũ Quang Huy',
  LINH: 'Đặng Thùy Linh',
  TOAN: 'Lương Đức Toàn',
  NHUNG: 'Bùi Thị Hồng Nhung',
}

export const mockUsers: User[] = [
  { id: 'u-001', name: OWNER.TOAN, email: 'toanld3@viettel.com.vn', role: 'admin', team: TEAM.OPS, dataOwnership: [], isActive: true, lastLoginAt: at(0, '07:52') },
  { id: 'u-002', name: OWNER.HA, email: 'hant86@viettel.com.vn', role: 'data_steward', team: TEAM.BDA_TT, dataOwnership: ['ds-001', 'ds-012', 'ds-013', 'ds-014', 'ds-015', 'ds-016', 'ds-017', 'ds-018', 'ds-020'], isActive: true, lastLoginAt: at(0, '08:11') },
  { id: 'u-003', name: OWNER.DUC_ANH, email: 'anhpd27@viettel.com.vn', role: 'data_steward', team: TEAM.BDA_KH, dataOwnership: ['ds-002', 'ds-003', 'ds-004', 'ds-019'], isActive: true, lastLoginAt: at(0, '08:26') },
  { id: 'u-004', name: OWNER.NAM, email: 'namlh14@viettel.com.vn', role: 'data_steward', team: TEAM.DE, dataOwnership: ['ds-005', 'ds-006', 'ds-007', 'ds-008', 'ds-009', 'ds-010', 'ds-011'], isActive: true, lastLoginAt: at(0, '07:35') },
  { id: 'u-005', name: OWNER.ANH, email: 'anhtn41@viettel.com.vn', role: 'data_steward', team: TEAM.DA, dataOwnership: ['ds-021', 'ds-022', 'ds-023', 'ds-024', 'ds-025'], isActive: true, lastLoginAt: at(1, '17:48') },
  { id: 'u-006', name: OWNER.HUY, email: 'huyvq9@viettel.com.vn', role: 'analyst', team: TEAM.BDA_TT, dataOwnership: [], isActive: true, lastLoginAt: at(0, '09:03') },
  { id: 'u-007', name: OWNER.LINH, email: 'linhdt52@viettel.com.vn', role: 'analyst', team: TEAM.DA, dataOwnership: [], isActive: true, lastLoginAt: at(1, '15:20') },
  { id: 'u-008', name: OWNER.NHUNG, email: 'nhungbth2@viettel.com.vn', role: 'viewer', team: TEAM.KSNB, dataOwnership: [], isActive: true, lastLoginAt: at(2, '10:14') },
]

// ════════════════════════════════════════════════════════════════════════════
// Danh mục dữ liệu: bảng L1/L2 trên HDFS, báo cáo theo phiếu PYC, chỉ tiêu KPI
// ════════════════════════════════════════════════════════════════════════════

function scores(c: number, v: number, cons: number, u: number, a: number, t: number) {
  const dimensionScores: Record<QualityDimension, number> = { completeness: c, validity: v, consistency: cons, uniqueness: u, accuracy: a, timeliness: t }
  const overallScore = Math.round((c + v + cons + u + a + t) / 6)
  return { overallScore, dimensionScores }
}

interface SrcDef {
  id: string; name: string; layer: 'L1' | 'L2'; desc: string; owner: string; team: string; category: string
  partition: 'daily' | 'none'; mode: 'append' | 'overwrite'; readyBy: string; created: number
  s: ReturnType<typeof scores>; profiledAt: string
}

const SOURCE_DEFS: SrcDef[] = [
  { id: 'ds-002', name: 'L2_VTM_CUSTOMER', layer: 'L2', owner: OWNER.DUC_ANH, team: TEAM.BDA_KH, category: 'Khách hàng',
    desc: 'Hồ sơ khách hàng Viettel Money (ảnh chụp mới nhất): định danh, giấy tờ, trạng thái tài khoản, nguồn tiền, thiết bị',
    partition: 'none', mode: 'overwrite', readyBy: '07:00', created: 585, s: scores(91, 88, 92, 99, 89, 96), profiledAt: at(0, '07:24') },
  { id: 'ds-001', name: 'L2_VTM_TRANSACTION_GROUP_V02', layer: 'L2', owner: OWNER.HA, team: TEAM.BDA_TT, category: 'Giao dịch',
    desc: 'Giao dịch Viettel Money hợp nhất từ các cổng BCCS, SPI, KPP, ETC, CDCN; mỗi dòng là một giao dịch kèm dịch vụ, nguồn tiền, phí, voucher và cây kênh 4 cấp',
    partition: 'daily', mode: 'append', readyBy: '06:30', created: 612, s: scores(96, 93, 90, 99, 92, 95), profiledAt: at(0, '06:52') },
  { id: 'ds-003', name: 'L2_VTM_CUSTOMER_HISTORY_UPDATE', layer: 'L2', owner: OWNER.DUC_ANH, team: TEAM.BDA_KH, category: 'Khách hàng',
    desc: 'Lịch sử thay đổi thông tin khách hàng theo ngày (đổi trạng thái, cấp độ, giấy tờ, kênh phát triển)',
    partition: 'daily', mode: 'append', readyBy: '07:30', created: 540, s: scores(97, 96, 91, 98, 91, 96), profiledAt: at(0, '07:41') },
  { id: 'ds-004', name: 'L2_VTM_LATCHED_CHANNEL', layer: 'L2', owner: OWNER.DUC_ANH, team: TEAM.BDA_KH, category: 'Khách hàng',
    desc: 'Kênh chốt phát triển khách hàng: AppsFlyer, giới thiệu, bán chéo, kênh online/offline và cây kênh 4 cấp',
    partition: 'daily', mode: 'overwrite', readyBy: '08:00', created: 498, s: scores(88, 93, 90, 99, 86, 84), profiledAt: at(0, '08:17') },
  { id: 'ds-005', name: 'L1_BANKPLUS_VIETTELPAY_CUSTOMER', layer: 'L1', owner: OWNER.NAM, team: TEAM.DE, category: 'Nguồn BankPlus',
    desc: 'Bảng khách hàng ví đồng bộ nguyên trạng từ hệ thống BankPlus (thuê bao, tài khoản, giấy tờ, cửa hàng, nhân viên phát triển)',
    partition: 'none', mode: 'overwrite', readyBy: '05:00', created: 702, s: scores(90, 91, 86, 98, 88, 93), profiledAt: at(0, '05:38') },
  { id: 'ds-006', name: 'L1_BANKPLUS_CUST_MOBILE', layer: 'L1', owner: OWNER.NAM, team: TEAM.DE, category: 'Nguồn BankPlus',
    desc: 'Thuê bao gắn với tài khoản ví trên BankPlus: trạng thái thuê bao, PIN, cấp độ, kênh đăng ký',
    partition: 'none', mode: 'overwrite', readyBy: '05:00', created: 702, s: scores(95, 95, 87, 99, 89, 96), profiledAt: at(0, '05:31') },
  { id: 'ds-007', name: 'L1_BANKPLUS_CUST_PROFILE', layer: 'L1', owner: OWNER.NAM, team: TEAM.DE, category: 'Nguồn BankPlus',
    desc: 'Thông tin định danh rút gọn của khách hàng trên BankPlus (tên, loại và số giấy tờ)',
    partition: 'none', mode: 'overwrite', readyBy: '05:00', created: 702, s: scores(98, 97, 94, 99, 92, 98), profiledAt: at(0, '05:22') },
  { id: 'ds-008', name: 'L1_BANKPLUS_MOBILE_MONEY_SRC', layer: 'L1', owner: OWNER.NAM, team: TEAM.DE, category: 'Nguồn BankPlus',
    desc: 'Nguồn tiền Mobile Money gắn với thuê bao: tài khoản, thẻ, hạn mức, trạng thái nguồn',
    partition: 'none', mode: 'overwrite', readyBy: '05:15', created: 655, s: scores(93, 90, 90, 99, 88, 95), profiledAt: at(0, '05:44') },
  { id: 'ds-009', name: 'L1_BANKPLUS_LINK_BANK_TOKEN', layer: 'L1', owner: OWNER.NAM, team: TEAM.DE, category: 'Nguồn BankPlus',
    desc: 'Token liên kết tài khoản ngân hàng với ví (ngày cấp, hạn token, ngân hàng nguồn tiền)',
    partition: 'none', mode: 'overwrite', readyBy: '05:15', created: 655, s: scores(97, 96, 88, 100, 90, 97), profiledAt: at(0, '05:47') },
  { id: 'ds-010', name: 'L1_BANKPLUS_NAPAS_TOKEN', layer: 'L1', owner: OWNER.NAM, team: TEAM.DE, category: 'Nguồn BankPlus',
    desc: 'Token thẻ nội địa liên kết qua NAPAS',
    partition: 'none', mode: 'overwrite', readyBy: '05:15', created: 655, s: scores(96, 95, 87, 99, 89, 96), profiledAt: at(0, '05:49') },
  { id: 'ds-011', name: 'L1_BANKPLUS_EBANKING_SOURCE', layer: 'L1', owner: OWNER.NAM, team: TEAM.DE, category: 'Nguồn BankPlus',
    desc: 'Nguồn tiền e-banking đăng ký trên ví',
    partition: 'none', mode: 'overwrite', readyBy: '05:15', created: 655, s: scores(98, 97, 93, 100, 91, 97), profiledAt: at(0, '05:50') },
  { id: 'ds-012', name: 'L1_BCCS_TRANS_GW', layer: 'L1', owner: OWNER.HA, team: TEAM.BDA_TT, category: 'Nguồn cổng giao dịch',
    desc: 'Log giao dịch qua cổng BCCS (nạp, rút, chuyển, tiết kiệm) theo ngày',
    partition: 'daily', mode: 'append', readyBy: '05:30', created: 690, s: scores(94, 93, 87, 99, 88, 95), profiledAt: at(0, '05:58') },
  { id: 'ds-013', name: 'L1_BCCS_TRANS_GW1', layer: 'L1', owner: OWNER.HA, team: TEAM.BDA_TT, category: 'Nguồn cổng giao dịch',
    desc: 'Log giao dịch cổng BCCS cụm 2 (cùng cấu trúc L1_BCCS_TRANS_GW, không có REQUEST_CONTENT/RESPONSE_CONTENT)',
    partition: 'daily', mode: 'append', readyBy: '05:30', created: 420, s: scores(91, 93, 88, 97, 90, 81), profiledAt: at(0, '06:41') },
  { id: 'ds-014', name: 'L1_KPP_TRANS_GW_BCCS', layer: 'L1', owner: OWNER.HA, team: TEAM.BDA_TT, category: 'Nguồn cổng giao dịch',
    desc: 'Giao dịch kênh phân phối (KPP) đẩy sang BCCS: bán hàng, chiết khấu, xuất hoá đơn',
    partition: 'daily', mode: 'append', readyBy: '05:30', created: 610, s: scores(92, 86, 89, 97, 90, 94), profiledAt: at(0, '06:03') },
  { id: 'ds-015', name: 'L1_SPI_OCS_TRANS_GW', layer: 'L1', owner: OWNER.HA, team: TEAM.BDA_TT, category: 'Nguồn cổng giao dịch',
    desc: 'Giao dịch nạp, trừ tiền tài khoản viễn thông qua cổng SPI - OCS',
    partition: 'daily', mode: 'append', readyBy: '05:30', created: 640, s: scores(93, 92, 89, 96, 90, 91), profiledAt: at(0, '06:05') },
  { id: 'ds-016', name: 'L1_ETC_SPI_MB_TRANS_GW', layer: 'L1', owner: OWNER.HA, team: TEAM.BDA_TT, category: 'Nguồn cổng giao dịch',
    desc: 'Giao dịch thu phí không dừng (ETC) qua cổng SPI: trạm, làn, biển số, đồng bộ eGate',
    partition: 'daily', mode: 'append', readyBy: '05:30', created: 575, s: scores(96, 95, 88, 99, 90, 96), profiledAt: at(0, '06:07') },
  { id: 'ds-017', name: 'L1_CDCN_CUSTOMER_SERVICE_SPI_TRANS_GW', layer: 'L1', owner: OWNER.HA, team: TEAM.BDA_TT, category: 'Nguồn cổng giao dịch',
    desc: 'Log gọi API dịch vụ khách hàng của CDCN qua cổng SPI',
    partition: 'daily', mode: 'append', readyBy: '05:30', created: 380, s: scores(98, 96, 93, 99, 92, 98), profiledAt: at(0, '06:08') },
]

const SOURCE_TABLES: DataSource[] = SOURCE_DEFS.map(d => ({
  id: d.id, name: d.name, tableName: d.name, type: 'database', description: d.desc,
  schema: d.layer === 'L1' ? 'bi_raw_zone' : 'bi_business_zone',
  status: 'active', owner: d.owner, team: d.team, category: d.category,
  rowCount: TABLE_PROFILE_ROWS[d.name], lastProfiled: d.profiledAt,
  ...d.s,
  createdAt: at(d.created, '10:00'), updatedAt: d.profiledAt,
  moduleType: 'source', dataRequiredByTime: d.readyBy,
  syncSource: 'sqlwf', partitionBy: d.partition, mode: d.mode,
  area: d.layer === 'L1' ? 'bi_raw_zone' : 'bi_business_zone',
  hdfsLayer: d.layer, columns: TABLE_COLUMNS[d.name],
}))

const REPORTS_AND_KPIS: DataSource[] = [
  {
    id: 'ds-018', name: 'RPT_VTM_GIAO_DICH_NGAY', tableName: 'RPT_VTM_GIAO_DICH_NGAY', type: 'sql', schema: 'bi_business_zone',
    description: 'PYC_31842 - Báo cáo số lượng, giá trị giao dịch Viettel Money theo ngày, dịch vụ, nguồn tiền, kênh cấp 1',
    status: 'active', owner: OWNER.HA, team: TEAM.BDA_TT, category: 'Báo cáo ngày',
    rowCount: 18426, lastProfiled: at(0, '07:46'), ...scores(97, 96, 93, 99, 92, 95),
    createdAt: at(260, '14:00'), updatedAt: at(0, '07:46'), moduleType: 'report', sourceTableIds: ['ds-001'],
    dataRequiredByTime: '08:00', syncSource: 'sqlwf', partitionBy: 'daily', mode: 'overwrite', area: 'bi_business_zone', hdfsLayer: 'L6',
    columns: ['NGAY_GD', 'SERVICE_CODE', 'SERVICE_NAME', 'MONEY_SOURCE', 'KENH_CAP_1', 'SL_GD', 'SL_GD_THANH_CONG', 'TONG_GTGD', 'TONG_PHI', 'SL_KH_PHAT_SINH', 'PARTITION_DATE'],
  },
  {
    id: 'ds-019', name: 'RPT_VTM_KH_MOI_NGAY', tableName: 'RPT_VTM_KH_MOI_NGAY', type: 'sql', schema: 'bi_business_zone',
    description: 'PYC_32107 - Báo cáo khách hàng mở mới, định danh thành công theo ngày và kênh chốt',
    status: 'active', owner: OWNER.DUC_ANH, team: TEAM.BDA_KH, category: 'Báo cáo ngày',
    rowCount: 2214, lastProfiled: at(0, '08:34'), ...scores(95, 94, 87, 99, 84, 92),
    createdAt: at(214, '09:30'), updatedAt: at(0, '08:34'), moduleType: 'report', sourceTableIds: ['ds-002', 'ds-004'],
    dataRequiredByTime: '08:30', syncSource: 'sqlwf', partitionBy: 'daily', mode: 'overwrite', area: 'bi_business_zone', hdfsLayer: 'L6',
    columns: ['NGAY_BC', 'LATCHED_CHANNEL', 'KENH_CAP_1', 'KENH_CAP_2', 'SL_KH_MO_MOI', 'SL_KH_DINH_DANH', 'SL_KH_LIEN_KET_NH', 'PARTITION_DATE'],
  },
  {
    id: 'ds-020', name: 'RPT_DOI_SOAT_BCCS_GW_NGAY', tableName: 'RPT_DOI_SOAT_BCCS_GW_NGAY', type: 'sql', schema: 'bi_business_zone',
    description: 'PYC_30955 - Đối soát số lượng, giá trị giao dịch giữa cổng BCCS (2 cụm) và bảng giao dịch hợp nhất L2',
    status: 'active', owner: OWNER.HA, team: TEAM.BDA_TT, category: 'Đối soát',
    rowCount: 186, lastProfiled: at(0, '09:12'), ...scores(93, 94, 88, 99, 86, 89),
    createdAt: at(301, '16:20'), updatedAt: at(0, '09:12'), moduleType: 'report', sourceTableIds: ['ds-012', 'ds-013', 'ds-001'],
    dataRequiredByTime: '09:00', syncSource: 'sqlwf', partitionBy: 'daily', mode: 'overwrite', area: 'bi_business_zone', hdfsLayer: 'L6',
    columns: ['NGAY_DOI_SOAT', 'PROCESS_CODE', 'SL_GD_GW', 'TONG_TIEN_GW', 'SL_GD_L2', 'TONG_TIEN_L2', 'CHENH_LECH_SL', 'CHENH_LECH_TIEN', 'PARTITION_DATE'],
  },
  {
    id: 'ds-021', name: 'KPI_VTM_GTGD_THANG', tableName: 'KPI_VTM_GTGD_THANG', type: 'sql', schema: 'bi_business_zone',
    description: 'Tổng giá trị giao dịch thành công Viettel Money trong tháng (tỷ đồng)',
    status: 'active', owner: OWNER.ANH, team: TEAM.DA, category: 'Chỉ tiêu tháng',
    rowCount: 36, lastProfiled: at(0, '09:40'), ...scores(97, 96, 88, 99, 91, 96),
    createdAt: at(190, '10:00'), updatedAt: at(0, '09:40'), moduleType: 'kpi', sourceTableIds: ['ds-018'], periodType: 'monthly',
    kpiFormula: "SUM(TONG_GTGD) / 1e9 WHERE NGAY_GD thuộc tháng", childKpiIds: ['ds-022', 'ds-023', 'ds-024'], dataRequiredByTime: '10:00',
    syncSource: 'sqlwf', partitionBy: 'monthly', mode: 'overwrite', area: 'bi_business_zone', hdfsLayer: 'L6',
  },
  {
    id: 'ds-022', name: 'KPI_VTM_GTGD_CHUYEN_TIEN', tableName: 'KPI_VTM_GTGD_CHUYEN_TIEN', type: 'sql', schema: 'bi_business_zone',
    description: 'Giá trị giao dịch chuyển tiền (ví - ví, ví - ngân hàng) trong tháng',
    status: 'active', owner: OWNER.ANH, team: TEAM.DA, category: 'Chỉ tiêu tháng',
    rowCount: 72, lastProfiled: at(0, '09:41'), ...scores(96, 96, 88, 99, 90, 96),
    createdAt: at(190, '10:00'), updatedAt: at(0, '09:41'), moduleType: 'kpi', sourceTableIds: ['ds-018'], periodType: 'monthly',
    kpiFormula: "SUM(TONG_GTGD) WHERE SERVICE_CODE IN ('TRANSFER_P2P','TRANSFER_BANK')", parentKpiId: 'ds-021',
    syncSource: 'sqlwf', partitionBy: 'monthly', mode: 'overwrite', area: 'bi_business_zone', hdfsLayer: 'L6',
  },
  {
    id: 'ds-023', name: 'KPI_VTM_GTGD_THANH_TOAN', tableName: 'KPI_VTM_GTGD_THANH_TOAN', type: 'sql', schema: 'bi_business_zone',
    description: 'Giá trị giao dịch thanh toán (hoá đơn, QR, ETC, nạp tiền điện thoại) trong tháng',
    status: 'active', owner: OWNER.ANH, team: TEAM.DA, category: 'Chỉ tiêu tháng',
    rowCount: 144, lastProfiled: at(0, '09:41'), ...scores(97, 96, 94, 99, 92, 96),
    createdAt: at(190, '10:00'), updatedAt: at(0, '09:41'), moduleType: 'kpi', sourceTableIds: ['ds-018'], periodType: 'monthly',
    kpiFormula: "SUM(TONG_GTGD) WHERE SERVICE_CODE IN ('BILL_ELECTRIC','QR_PAYMENT','ETC_TOLL','TOPUP_MOBILE')", parentKpiId: 'ds-021',
    syncSource: 'sqlwf', partitionBy: 'monthly', mode: 'overwrite', area: 'bi_business_zone', hdfsLayer: 'L6',
  },
  {
    id: 'ds-024', name: 'KPI_VTM_GTGD_NAP_RUT', tableName: 'KPI_VTM_GTGD_NAP_RUT', type: 'sql', schema: 'bi_business_zone',
    description: 'Giá trị nạp tiền vào ví và rút tiền về ngân hàng trong tháng',
    status: 'active', owner: OWNER.ANH, team: TEAM.DA, category: 'Chỉ tiêu tháng',
    rowCount: 72, lastProfiled: at(0, '09:42'), ...scores(96, 95, 87, 99, 89, 96),
    createdAt: at(190, '10:00'), updatedAt: at(0, '09:42'), moduleType: 'kpi', sourceTableIds: ['ds-018'], periodType: 'monthly',
    kpiFormula: "SUM(TONG_GTGD) WHERE SERVICE_CODE IN ('CASHIN_BANK','CASHOUT_BANK')", parentKpiId: 'ds-021',
    syncSource: 'sqlwf', partitionBy: 'monthly', mode: 'overwrite', area: 'bi_business_zone', hdfsLayer: 'L6',
  },
  {
    id: 'ds-025', name: 'KPI_VTM_KH_HOAT_DONG_THANG', tableName: 'KPI_VTM_KH_HOAT_DONG_THANG', type: 'sql', schema: 'bi_business_zone',
    description: 'Số khách hàng có ít nhất 1 giao dịch tài chính thành công trong tháng (MAU)',
    status: 'active', owner: OWNER.ANH, team: TEAM.DA, category: 'Chỉ tiêu tháng',
    rowCount: 36, lastProfiled: at(0, '09:44'), ...scores(98, 97, 94, 99, 92, 96),
    createdAt: at(176, '10:00'), updatedAt: at(0, '09:44'), moduleType: 'kpi', sourceTableIds: ['ds-018', 'ds-019'], periodType: 'monthly',
    kpiFormula: "COUNT(DISTINCT customer_code_vt) WHERE trans_status = '1'", dataRequiredByTime: '10:00',
    syncSource: 'sqlwf', partitionBy: 'monthly', mode: 'overwrite', area: 'bi_business_zone', hdfsLayer: 'L6',
  },
]

// Ngưỡng riêng cho bảng giao dịch trọng yếu
SOURCE_TABLES.find(d => d.id === 'ds-001')!.thresholdOverrides = {
  completeness: { warning: 97, critical: 94 },
  uniqueness: { warning: 99, critical: 97 },
  timeliness: { warning: 95, critical: 90 },
}

export const mockDataSources: DataSource[] = [...SOURCE_TABLES, ...REPORTS_AND_KPIS]

const T = Object.fromEntries(mockDataSources.map(d => [d.id, d.name])) as Record<string, string>

// ════════════════════════════════════════════════════════════════════════════
// Quy tắc chất lượng (điểm = % bản ghi đạt; ngưỡng: cảnh báo khi < W, không đạt khi < C)
// ════════════════════════════════════════════════════════════════════════════

let ruleSeq = 0
function rule(
  tableId: string, dimension: QualityDimension, name: string, description: string,
  metricConfig: MetricConfig, score: number, warning: number, critical: number,
  createdBy: string, runDaysAgo = 0, runAt = '06:50', createdDaysAgo = 150,
): QualityRule {
  ruleSeq += 1
  const lastResult: RuleResultStatus = score >= warning ? 'pass' : score >= critical ? 'warning' : 'fail'
  const columnName = metricConfig.column ?? metricConfig.sourceColumn
  return {
    id: `r-${String(ruleSeq).padStart(3, '0')}`, name, description, dimension, tableId, tableName: T[tableId],
    ...(columnName ? { columnName } : {}), metricConfig,
    threshold: { warning, critical }, status: 'active',
    lastRunAt: at(runDaysAgo, runAt), lastResult, lastScore: score,
    createdBy, createdAt: at(createdDaysAgo + (ruleSeq % 9) * 3, '14:30'),
  }
}

const TX = 'ds-001'
export const mockRules: QualityRule[] = [
  // ── L2_VTM_TRANSACTION_GROUP_V02 ── (r-001 … r-029)
  rule(TX, 'completeness', 'TXG - payment_id không null', 'Mã thanh toán là khoá của giao dịch, bắt buộc có giá trị', { metricType: 'not_null', column: 'payment_id' }, 100, 100, 99.9, OWNER.HA),
  rule(TX, 'completeness', 'TXG - request_id không null', 'Mã yêu cầu từ cổng giao dịch bắt buộc có giá trị', { metricType: 'not_null', column: 'request_id' }, 100, 100, 99.9, OWNER.HA),
  rule(TX, 'completeness', 'TXG - request_date không null', 'Thời điểm khởi tạo giao dịch bắt buộc có giá trị', { metricType: 'not_null', column: 'request_date' }, 100, 100, 99.9, OWNER.HA),
  rule(TX, 'completeness', 'TXG - trans_amount không null', 'Số tiền giao dịch bắt buộc có giá trị', { metricType: 'not_null', column: 'trans_amount' }, 100, 100, 99.9, OWNER.HA),
  rule(TX, 'completeness', 'TXG - trans_status không null', 'Trạng thái giao dịch bắt buộc có giá trị', { metricType: 'not_null', column: 'trans_status' }, 100, 100, 99.9, OWNER.HA),
  rule(TX, 'completeness', 'TXG - Tỷ lệ điền customer_code_vt ≥ 99%', 'Mã khách hàng Viettel phải có cho tối thiểu 99% giao dịch để ghép hồ sơ khách hàng', { metricType: 'fill_rate', column: 'customer_code_vt', minFillPct: 99 }, 98.74, 99, 97, OWNER.HA),
  rule(TX, 'completeness', 'TXG - ben_acc_no bắt buộc khi chuyển tiền ngân hàng', 'Giao dịch chuyển tiền đến ngân hàng phải có số tài khoản thụ hưởng', { metricType: 'conditional_not_null', column: 'ben_acc_no', condition: "service_code = 'TRANSFER_BANK'" }, 99.93, 99.5, 98, OWNER.HUY),
  rule(TX, 'completeness', 'TXG - Số dòng phân vùng trong ngưỡng', 'Mỗi PARTITION_DATE phải có từ 7 triệu đến 15 triệu giao dịch', { metricType: 'row_count', minRows: 7000000, maxRows: 15000000 }, 100, 100, 95, OWNER.HA),
  rule(TX, 'completeness', 'TXG - Biến động số dòng so với 7 ngày ≤ 25%', 'Số dòng phân vùng mới không lệch quá 25% so với trung bình 7 phân vùng trước', { metricType: 'volume_change', timeColumn: 'PARTITION_DATE', lookbackPeriod: 7, maxChangePct: 25 }, 97.6, 95, 85, OWNER.HA),
  rule(TX, 'completeness', 'TXG - Đủ phân vùng 30 ngày liên tục', 'Không thiếu PARTITION_DATE nào trong 30 ngày gần nhất', { metricType: 'time_coverage', timeColumn: 'PARTITION_DATE', granularity: 'day', coverageDays: 30, minCoveragePct: 100 }, 100, 100, 96, OWNER.HA),
  rule(TX, 'validity', 'TXG - msisdn đúng định dạng mã hoá SHA-256', 'Số thuê bao lưu dạng mã hoá SHA-256: chuỗi 64 ký tự hex chữ thường', { metricType: 'format_regex', column: 'msisdn', pattern: '^[0-9a-f]{64}$' }, 99.12, 99.5, 98, OWNER.HUY),
  rule(TX, 'validity', 'TXG - trans_status thuộc danh mục', 'Trạng thái giao dịch chỉ nhận 0 (khởi tạo), 1 (thành công), 2 (thất bại), 3 (chờ xử lý), 4 (đã hoàn)', { metricType: 'allowed_values', column: 'trans_status', allowedValues: ['0', '1', '2', '3', '4'] }, 100, 99.9, 99, OWNER.HA),
  rule(TX, 'validity', 'TXG - money_flow thuộc danh mục', 'Chiều dòng tiền chỉ nhận IN, OUT, INTERNAL', { metricType: 'allowed_values', column: 'money_flow', allowedValues: ['IN', 'OUT', 'INTERNAL'] }, 100, 99.9, 99, OWNER.HA),
  rule(TX, 'validity', 'TXG - currency_unit = VND', 'Ví Viettel Money chỉ giao dịch VND', { metricType: 'allowed_values', column: 'currency_unit', allowedValues: ['VND'] }, 100, 100, 99.9, OWNER.HA),
  rule(TX, 'validity', 'TXG - trans_amount trong khoảng 1.000đ - 500 triệu', 'Số tiền một giao dịch nằm trong hạn mức sản phẩm', { metricType: 'value_range', column: 'trans_amount', minValue: 1000, maxValue: 500000000 }, 99.99, 99.9, 99.5, OWNER.HA),
  rule(TX, 'validity', 'TXG - PARTITION_DATE dạng yyyyMMdd', 'Khoá phân vùng là chuỗi 8 chữ số', { metricType: 'format_regex', column: 'PARTITION_DATE', pattern: '^[0-9]{8}$' }, 100, 100, 99.9, OWNER.HA),
  rule(TX, 'validity', 'TXG - trans_content không chứa dữ liệu thử nghiệm', 'Loại giao dịch kiểm thử còn sót trên môi trường thật', { metricType: 'blacklist_pattern', column: 'trans_content', blacklistPattern: 'test|TEST|thu nghiem|TESTING' }, 99.96, 99.5, 99, OWNER.HUY),
  rule(TX, 'consistency', 'TXG - response_date ≥ request_date', 'Thời điểm phản hồi không được trước thời điểm yêu cầu', { metricType: 'custom_expression', expression: 'response_date >= request_date' }, 99.87, 99.5, 99, OWNER.HA),
  rule(TX, 'consistency', 'TXG - final_amount khớp số tiền, phí, giảm trừ', 'final_amount = trans_amount + customer_fee - discount - voucher_amount', { metricType: 'custom_expression', expression: 'final_amount = trans_amount + COALESCE(customer_fee,0) - COALESCE(discount,0) - COALESCE(voucher_amount,0)' }, 98.92, 99, 97, OWNER.HA),
  rule(TX, 'consistency', 'TXG - acc_no tồn tại trong L2_VTM_CUSTOMER', 'Tài khoản ví của giao dịch phải có trong hồ sơ khách hàng', { metricType: 'referential_integrity', column: 'acc_no', refTable: 'L2_VTM_CUSTOMER', refColumn: 'acc_no' }, 99.41, 99, 97, OWNER.HA),
  rule(TX, 'consistency', 'TXG - trans_amount kiểu DECIMAL', 'Cột số tiền giữ đúng kiểu DECIMAL(20,2) sau mỗi lần đổi job', { metricType: 'fixed_datatype', column: 'trans_amount', dataType: 'DECIMAL' }, 100, 100, 100, OWNER.HA),
  rule(TX, 'uniqueness', 'TXG - payment_id không trùng', 'Mỗi giao dịch chỉ xuất hiện một lần trong phân vùng', { metricType: 'duplicate_single', column: 'payment_id' }, 100, 100, 99.99, OWNER.HA),
  rule(TX, 'uniqueness', 'TXG - (request_id, PARTITION_SOURCE) duy nhất', 'Cùng một mã yêu cầu không lặp lại trong cùng cổng nguồn', { metricType: 'duplicate_composite', columns: ['request_id', 'PARTITION_SOURCE'] }, 99.99, 99.99, 99.9, OWNER.HA),
  rule(TX, 'accuracy', 'TXG - Giá trị trung bình giao dịch hợp lý', 'Trung bình trans_amount của phân vùng nằm trong 150.000đ - 3.000.000đ', { metricType: 'statistics_bound', column: 'trans_amount', statisticType: 'mean', minValue: 150000, maxValue: 3000000 }, 100, 100, 95, OWNER.HA),
  rule(TX, 'accuracy', 'TXG - Tổng giá trị giao dịch ngày trong ngưỡng', 'SUM(trans_amount) mỗi phân vùng từ 5.000 tỷ đến 12.000 tỷ', { metricType: 'sum_range', column: 'trans_amount', minValue: 5000000000000, maxValue: 12000000000000 }, 100, 100, 95, OWNER.HA),
  rule(TX, 'accuracy', 'TXG - Giao dịch thành công có error_code 00', 'Giao dịch trans_status = 1 phải mang mã lỗi 00', { metricType: 'expression_pct', expression: "trans_status <> '1' OR error_code = '00'", minPassPct: 99.5 }, 99.81, 99.5, 98, OWNER.HA),
  rule(TX, 'accuracy', 'TXG - PARTITION_SOURCE thuộc 5 cổng nguồn', 'Giá trị cổng nguồn khớp danh mục BCCS, SPI, KPP, ETC, CDCN', { metricType: 'allowed_values', column: 'PARTITION_SOURCE', allowedValues: ['BCCS', 'SPI', 'KPP', 'ETC', 'CDCN'] }, 100, 100, 99.9, OWNER.HA),
  rule(TX, 'timeliness', 'TXG - Phân vùng D-1 sẵn sàng trước 06:30', 'Job L2 phải ghi xong PARTITION_DATE hôm qua trước 06:30 (tỷ lệ ngày đúng hạn trong 30 ngày)', { metricType: 'on_time', column: 'PARTITION_DATE', slaTime: '06:30', alertWindowMinutes: 30 }, 96.67, 95, 90, OWNER.HA),
  rule(TX, 'timeliness', 'TXG - request_date mới nhất không quá 30 giờ', 'Giao dịch mới nhất trong bảng không cũ hơn 30 giờ', { metricType: 'freshness', column: 'request_date', maxAge: 30, maxAgeUnit: 'hours' }, 100, 100, 95, OWNER.HA),

  // ── L2_VTM_CUSTOMER ──
  rule('ds-002', 'completeness', 'KH - cust_id không null', 'Mã khách hàng bắt buộc', { metricType: 'not_null', column: 'cust_id' }, 100, 100, 99.9, OWNER.DUC_ANH, 0, '07:20'),
  rule('ds-002', 'uniqueness', 'KH - cust_id không trùng', 'Mỗi khách hàng một dòng trong ảnh chụp', { metricType: 'duplicate_single', column: 'cust_id' }, 100, 100, 99.99, OWNER.DUC_ANH, 0, '07:20'),
  rule('ds-002', 'completeness', 'KH - id_no bắt buộc khi đã định danh', 'Khách hàng hoạt động và đã định danh phải có số giấy tờ', { metricType: 'conditional_not_null', column: 'id_no', condition: "account_status = '1' AND identify_status = '1'" }, 99.62, 99.5, 98, OWNER.DUC_ANH, 0, '07:20'),
  rule('ds-002', 'validity', 'KH - id_type thuộc danh mục', 'Loại giấy tờ: CCCD, CMND, HC (hộ chiếu)', { metricType: 'allowed_values', column: 'id_type', allowedValues: ['CCCD', 'CMND', 'HC'] }, 99.97, 99.5, 99, OWNER.DUC_ANH, 0, '07:20'),
  rule('ds-002', 'validity', 'KH - id_no 9 hoặc 12 chữ số', 'CMND 9 số, CCCD 12 số', { metricType: 'format_regex', column: 'id_no', pattern: '^([0-9]{9}|[0-9]{12})$' }, 99.38, 99.5, 98, OWNER.DUC_ANH, 0, '07:20'),
  rule('ds-002', 'completeness', 'KH - Tỷ lệ điền birthday ≥ 98%', 'Ngày sinh cần cho phân khúc khách hàng', { metricType: 'fill_rate', column: 'birthday', minFillPct: 98 }, 98.1, 98, 96, OWNER.DUC_ANH, 0, '07:20'),
  rule('ds-002', 'validity', 'KH - Tuổi khách hàng 15 - 100', 'Tuổi tính từ birthday nằm trong 15 đến 100', { metricType: 'value_range', column: 'birthday', minValue: 15, maxValue: 100 }, 99.71, 99.5, 98, OWNER.DUC_ANH, 0, '07:20'),
  rule('ds-002', 'validity', 'KH - type_os thuộc danh mục', 'Hệ điều hành thiết bị: ANDROID, IOS', { metricType: 'allowed_values', column: 'type_os', allowedValues: ['ANDROID', 'IOS'] }, 99.84, 99.5, 98, OWNER.DUC_ANH, 0, '07:20'),
  rule('ds-002', 'completeness', 'KH - Số dòng ảnh chụp 40 - 45 triệu', 'Ảnh chụp khách hàng mỗi ngày nằm trong 40 đến 45 triệu dòng', { metricType: 'row_count', minRows: 40000000, maxRows: 45000000 }, 100, 100, 95, OWNER.DUC_ANH, 0, '07:20'),
  rule('ds-002', 'timeliness', 'KH - Ảnh chụp sẵn sàng trước 07:00', 'Tỷ lệ ngày ghi xong trước 07:00 trong 30 ngày', { metricType: 'on_time', column: 'package_updated_time', slaTime: '07:00', alertWindowMinutes: 30 }, 100, 95, 90, OWNER.DUC_ANH, 0, '07:20'),

  // ── L2_VTM_CUSTOMER_HISTORY_UPDATE ──
  rule('ds-003', 'completeness', 'KHLS - mobile_id không null', 'Mã thuê bao ví bắt buộc', { metricType: 'not_null', column: 'mobile_id' }, 100, 100, 99.9, OWNER.DUC_ANH, 0, '07:38'),
  rule('ds-003', 'uniqueness', 'KHLS - (mobile_id, updated_date) duy nhất', 'Không ghi trùng một lần cập nhật', { metricType: 'duplicate_composite', columns: ['mobile_id', 'updated_date'] }, 99.96, 99.9, 99.5, OWNER.DUC_ANH, 0, '07:38'),
  rule('ds-003', 'completeness', 'KHLS - Biến động số dòng ≤ 40%', 'Số lần cập nhật trong ngày không lệch quá 40% so với 7 ngày trước', { metricType: 'volume_change', timeColumn: 'PARTITION_DATE', lookbackPeriod: 7, maxChangePct: 40 }, 96.1, 90, 80, OWNER.DUC_ANH, 0, '07:38'),
  rule('ds-003', 'consistency', 'KHLS - updated_date cùng ngày phân vùng', 'Ngày cập nhật khớp PARTITION_DATE', { metricType: 'custom_expression', expression: "date_format(updated_date,'yyyyMMdd') = PARTITION_DATE" }, 99.72, 99.5, 98, OWNER.DUC_ANH, 0, '07:38'),
  rule('ds-003', 'timeliness', 'KHLS - Phân vùng D-1 trước 07:30', 'Tỷ lệ ngày đúng hạn trong 30 ngày', { metricType: 'on_time', column: 'PARTITION_DATE', slaTime: '07:30', alertWindowMinutes: 30 }, 100, 95, 90, OWNER.DUC_ANH, 0, '07:38'),

  // ── L2_VTM_LATCHED_CHANNEL ──
  rule('ds-004', 'completeness', 'KC - msisdn không null', 'Thuê bao là khoá của bảng', { metricType: 'not_null', column: 'msisdn' }, 100, 100, 99.9, OWNER.DUC_ANH, 0, '08:12'),
  rule('ds-004', 'uniqueness', 'KC - msisdn không trùng trong phân vùng', 'Mỗi thuê bao một kênh chốt', { metricType: 'duplicate_single', column: 'msisdn' }, 100, 100, 99.99, OWNER.DUC_ANH, 0, '08:12'),
  rule('ds-004', 'completeness', 'KC - Tỷ lệ điền latched_channel ≥ 98%', 'Thuê bao phải có kênh chốt', { metricType: 'fill_rate', column: 'latched_channel', minFillPct: 98 }, 97.9, 98, 95, OWNER.DUC_ANH, 0, '08:12'),
  rule('ds-004', 'validity', 'KC - latched_channel thuộc danh mục', 'Kênh chốt: ONLINE, STORE, AGENT, REFERRAL, TELESALE', { metricType: 'allowed_values', column: 'latched_channel', allowedValues: ['ONLINE', 'STORE', 'AGENT', 'REFERRAL', 'TELESALE'] }, 99.95, 99.5, 99, OWNER.DUC_ANH, 0, '08:12'),
  rule('ds-004', 'timeliness', 'KC - Phân vùng D-1 trước 08:00', 'Phụ thuộc dữ liệu AppsFlyer đổ về; tỷ lệ ngày đúng hạn 30 ngày', { metricType: 'on_time', column: 'PARTITION_DATE', slaTime: '08:00', alertWindowMinutes: 30 }, 93.33, 95, 90, OWNER.DUC_ANH, 0, '08:12'),

  // ── L1 BankPlus ──
  rule('ds-005', 'uniqueness', 'BP_VTP - mobile_id không trùng', 'Khoá thuê bao ví', { metricType: 'duplicate_single', column: 'mobile_id' }, 100, 100, 99.99, OWNER.NAM, 0, '05:35'),
  rule('ds-005', 'completeness', 'BP_VTP - msisdn không null', 'Thuê bao bắt buộc', { metricType: 'not_null', column: 'msisdn' }, 99.99, 99.9, 99.5, OWNER.NAM, 0, '05:35'),
  rule('ds-005', 'validity', 'BP_VTP - email đúng định dạng', 'Chỉ xét dòng có email', { metricType: 'format_regex', column: 'email', pattern: '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$' }, 98.7, 98, 95, OWNER.NAM, 0, '05:35'),
  rule('ds-005', 'validity', 'BP_VTP - gender thuộc M/F', 'Giới tính M, F', { metricType: 'allowed_values', column: 'gender', allowedValues: ['M', 'F'] }, 99.4, 99, 97, OWNER.NAM, 0, '05:35'),
  rule('ds-005', 'timeliness', 'BP_VTP - updated_date mới trong 26 giờ', 'Đồng bộ từ BankPlus không trễ quá 26 giờ', { metricType: 'freshness', column: 'updated_date', maxAge: 26, maxAgeUnit: 'hours' }, 100, 100, 95, OWNER.NAM, 0, '05:35'),
  rule('ds-006', 'uniqueness', 'BP_MOB - mobile_id không trùng', 'Khoá thuê bao', { metricType: 'duplicate_single', column: 'mobile_id' }, 100, 100, 99.99, OWNER.NAM, 0, '05:28'),
  rule('ds-006', 'validity', 'BP_MOB - network thuộc danh mục', 'Nhà mạng: VIETTEL, VINAPHONE, MOBIFONE', { metricType: 'allowed_values', column: 'network', allowedValues: ['VIETTEL', 'VINAPHONE', 'MOBIFONE'] }, 100, 99.9, 99, OWNER.NAM, 0, '05:28'),
  rule('ds-006', 'completeness', 'BP_MOB - acc_id không null', 'Thuê bao phải gắn tài khoản', { metricType: 'not_null', column: 'acc_id' }, 99.98, 99.9, 99.5, OWNER.NAM, 0, '05:28'),
  rule('ds-007', 'uniqueness', 'BP_PRF - cust_id không trùng', 'Khoá khách hàng', { metricType: 'duplicate_single', column: 'cust_id' }, 100, 100, 99.99, OWNER.NAM, 0, '05:20'),
  rule('ds-007', 'completeness', 'BP_PRF - id_no không null', 'Số giấy tờ của khách hàng', { metricType: 'not_null', column: 'id_no' }, 99.12, 99, 97, OWNER.NAM, 0, '05:20'),
  rule('ds-008', 'uniqueness', 'BP_MMS - MONEY_SRC_ID không trùng', 'Khoá nguồn tiền', { metricType: 'duplicate_single', column: 'MONEY_SRC_ID' }, 100, 100, 99.99, OWNER.NAM, 0, '05:42'),
  rule('ds-008', 'consistency', 'BP_MMS - MOBILE_ID tồn tại trong CUST_MOBILE', 'Nguồn tiền phải gắn thuê bao có thật', { metricType: 'referential_integrity', column: 'MOBILE_ID', refTable: 'L1_BANKPLUS_CUST_MOBILE', refColumn: 'mobile_id' }, 99.86, 99.5, 99, OWNER.NAM, 0, '05:42'),
  rule('ds-009', 'uniqueness', 'BP_LBT - token_id không trùng', 'Khoá token liên kết', { metricType: 'duplicate_single', column: 'token_id' }, 100, 100, 99.99, OWNER.NAM, 0, '05:45'),
  rule('ds-009', 'consistency', 'BP_LBT - Hạn token sau ngày cấp', 'token_expire_date > token_issue_date', { metricType: 'custom_expression', expression: 'token_expire_date > token_issue_date' }, 99.99, 99.9, 99.5, OWNER.NAM, 0, '05:45'),
  rule('ds-010', 'uniqueness', 'BP_NPT - id không trùng', 'Khoá token NAPAS', { metricType: 'duplicate_single', column: 'id' }, 100, 100, 99.99, OWNER.NAM, 0, '05:47'),
  rule('ds-010', 'validity', 'BP_NPT - bank_code thuộc danh mục ngân hàng', 'Mã ngân hàng phát hành thẻ hợp lệ', { metricType: 'allowed_values', column: 'bank_code', allowedValues: ['MB', 'VCB', 'BIDV', 'VTB', 'TCB', 'ACB', 'TPB', 'VPB', 'AGRIBANK', 'SHB'] }, 99.9, 99.5, 99, OWNER.NAM, 0, '05:47'),
  rule('ds-011', 'completeness', 'BP_EBK - bank_code không null', 'Nguồn e-banking phải có ngân hàng', { metricType: 'not_null', column: 'bank_code' }, 99.41, 99, 97, OWNER.NAM, 0, '05:48'),
  rule('ds-011', 'uniqueness', 'BP_EBK - id không trùng', 'Khoá nguồn e-banking', { metricType: 'duplicate_single', column: 'id' }, 100, 100, 99.99, OWNER.NAM, 0, '05:48'),

  // ── L1 cổng giao dịch ──
  rule('ds-012', 'completeness', 'BCCS_GW - REQUEST_ID không null', 'Mã yêu cầu bắt buộc', { metricType: 'not_null', column: 'REQUEST_ID' }, 100, 100, 99.9, OWNER.HA, 0, '05:55'),
  rule('ds-012', 'uniqueness', 'BCCS_GW - REQUEST_ID không trùng', 'Mã yêu cầu duy nhất trong phân vùng', { metricType: 'duplicate_single', column: 'REQUEST_ID' }, 99.99, 99.99, 99.9, OWNER.HA, 0, '05:55'),
  rule('ds-012', 'consistency', 'BCCS_GW - RESPONSE_DATE ≥ REQUEST_DATE', 'Thời điểm phản hồi sau thời điểm yêu cầu', { metricType: 'custom_expression', expression: 'RESPONSE_DATE >= REQUEST_DATE' }, 99.9, 99.5, 99, OWNER.HA, 0, '05:55'),
  rule('ds-012', 'completeness', 'BCCS_GW - Số dòng 3 - 5,5 triệu', 'Số giao dịch mỗi phân vùng', { metricType: 'row_count', minRows: 3000000, maxRows: 5500000 }, 100, 100, 95, OWNER.HA, 0, '05:55'),
  rule('ds-012', 'timeliness', 'BCCS_GW - Phân vùng D-1 trước 05:30', 'Tỷ lệ ngày đúng hạn trong 30 ngày', { metricType: 'on_time', column: 'PARTITION_DATE', slaTime: '05:30', alertWindowMinutes: 30 }, 96.67, 95, 90, OWNER.HA, 0, '05:55'),
  rule('ds-013', 'consistency', 'BCCS_GW1 - RESPONSE_DATE ≥ REQUEST_DATE', 'Thời điểm phản hồi sau thời điểm yêu cầu', { metricType: 'custom_expression', expression: 'RESPONSE_DATE >= REQUEST_DATE' }, 99.6, 99.5, 99, OWNER.HA, 0, '06:38'),
  rule('ds-013', 'timeliness', 'BCCS_GW1 - Phân vùng D-1 trước 05:30', 'Tỷ lệ ngày đúng hạn trong 30 ngày', { metricType: 'on_time', column: 'PARTITION_DATE', slaTime: '05:30', alertWindowMinutes: 30 }, 86.67, 95, 90, OWNER.HA, 0, '06:38'),
  rule('ds-013', 'completeness', 'BCCS_GW1 - Số dòng 3 - 5,5 triệu', 'Số giao dịch mỗi phân vùng', { metricType: 'row_count', minRows: 3000000, maxRows: 5500000 }, 100, 100, 95, OWNER.HA, 0, '06:38'),
  rule('ds-014', 'completeness', 'KPP_GW - request_id không null', 'Mã yêu cầu bắt buộc', { metricType: 'not_null', column: 'request_id' }, 100, 100, 99.9, OWNER.HA, 0, '06:00'),
  rule('ds-014', 'validity', 'KPP_GW - trans_amount 0 - 2 tỷ', 'Giá trị đơn hàng kênh phân phối', { metricType: 'value_range', column: 'trans_amount', minValue: 0, maxValue: 2000000000 }, 100, 99.9, 99, OWNER.HA, 0, '06:00'),
  rule('ds-015', 'uniqueness', 'SPI_OCS - request_id không trùng', 'Mã yêu cầu duy nhất', { metricType: 'duplicate_single', column: 'request_id' }, 100, 100, 99.99, OWNER.HA, 0, '06:02'),
  rule('ds-015', 'validity', 'SPI_OCS - amount 1.000 - 10 triệu', 'Hạn mức nạp tiền viễn thông', { metricType: 'value_range', column: 'amount', minValue: 1000, maxValue: 10000000 }, 99.97, 99.9, 99, OWNER.HA, 0, '06:02'),
  rule('ds-016', 'validity', 'ETC - plate_number đúng định dạng biển số', 'Biển số xe Việt Nam', { metricType: 'format_regex', column: 'plate_number', pattern: '^[0-9]{2}[A-Z]{1,2}-?[0-9]{4,5}$' }, 99.21, 99, 97, OWNER.HA, 0, '06:04'),
  rule('ds-016', 'completeness', 'ETC - station_code không null', 'Giao dịch phải có trạm thu phí', { metricType: 'not_null', column: 'station_code' }, 99.95, 99.9, 99.5, OWNER.HA, 0, '06:04'),
  rule('ds-017', 'completeness', 'CDCN - correlation_id không null', 'Mã truy vết lời gọi API', { metricType: 'not_null', column: 'correlation_id' }, 99.98, 99.9, 99.5, OWNER.HA, 0, '06:05'),
  rule('ds-017', 'timeliness', 'CDCN - request_time mới trong 26 giờ', 'Log API không trễ quá 26 giờ', { metricType: 'freshness', column: 'request_time', maxAge: 26, maxAgeUnit: 'hours' }, 100, 100, 95, OWNER.HA, 0, '06:05'),

  // ── Báo cáo ──
  rule('ds-018', 'accuracy', 'BC_GD - Đối soát tổng GTGD với L2', 'SUM(TONG_GTGD) báo cáo khớp SUM(trans_amount) giao dịch thành công của L2_VTM_TRANSACTION_GROUP_V02 (lệch ≤ 0,1%)', { metricType: 'aggregate_reconciliation', sourceTableId: 'ds-001', sourceColumn: 'trans_amount', reportColumn: 'TONG_GTGD', tolerancePct: 0.1 }, 99.96, 99.9, 99.5, OWNER.HA, 0, '07:45'),
  rule('ds-018', 'consistency', 'BC_GD - Số dòng khớp tổ hợp dịch vụ, nguồn tiền, kênh', 'Số dòng báo cáo bằng số tổ hợp (service_code, MONEY_SOURCE, level_id_1) phát sinh ở nguồn', { metricType: 'report_row_count_match', sourceTableId: 'ds-001', tolerancePct: 0 }, 100, 100, 99, OWNER.HA, 0, '07:45'),
  rule('ds-018', 'timeliness', 'BC_GD - Có dữ liệu trước 08:00', 'Tỷ lệ ngày đúng hạn trong 30 ngày', { metricType: 'on_time', column: 'PARTITION_DATE', slaTime: '08:00', alertWindowMinutes: 30 }, 100, 95, 90, OWNER.HA, 0, '07:45'),
  rule('ds-019', 'accuracy', 'BC_KH - Đối soát số KH mở mới với L2_VTM_CUSTOMER', 'SUM(SL_KH_MO_MOI) khớp COUNT(cust_id) có account_created_time trong ngày (lệch ≤ 0,2%)', { metricType: 'aggregate_reconciliation', sourceTableId: 'ds-002', sourceColumn: 'cust_id', reportColumn: 'SL_KH_MO_MOI', tolerancePct: 0.2 }, 99.9, 99.8, 99, OWNER.DUC_ANH, 0, '08:32'),
  rule('ds-019', 'timeliness', 'BC_KH - Có dữ liệu trước 08:30', 'Tỷ lệ ngày đúng hạn trong 30 ngày', { metricType: 'on_time', column: 'PARTITION_DATE', slaTime: '08:30', alertWindowMinutes: 30 }, 96.67, 95, 90, OWNER.DUC_ANH, 0, '08:32'),
  rule('ds-020', 'accuracy', 'DS_BCCS - Chênh lệch tiền cổng và L2 ≤ 0,05%', 'SUM(TONG_TIEN_GW) của 2 cụm cổng BCCS khớp SUM(trans_amount) giao dịch BCCS trên L2 theo PROCESS_CODE', { metricType: 'aggregate_reconciliation', sourceTableId: 'ds-001', sourceColumn: 'trans_amount', reportColumn: 'TONG_TIEN_GW', tolerancePct: 0.05 }, 99.82, 99.9, 99.5, OWNER.HA, 0, '09:10'),
  rule('ds-020', 'timeliness', 'DS_BCCS - Có dữ liệu trước 09:00', 'Phụ thuộc 2 cụm cổng BCCS; tỷ lệ ngày đúng hạn trong 30 ngày', { metricType: 'on_time', column: 'PARTITION_DATE', slaTime: '09:00', alertWindowMinutes: 30 }, 93.33, 95, 90, OWNER.HA, 0, '09:10'),

  // ── Chỉ tiêu KPI ──
  rule('ds-021', 'accuracy', 'KPI GTGD - Biến động so tháng trước ≤ 20%', 'Giá trị giao dịch tháng không biến động quá 20%', { metricType: 'kpi_variance', maxVariancePct: 20, column: 'GTGD_TY_DONG' }, 96.5, 90, 80, OWNER.ANH, 0, '09:38'),
  rule('ds-021', 'consistency', 'KPI GTGD - Tổng 3 nhóm dịch vụ = tổng', 'Chuyển tiền + thanh toán + nạp rút khớp tổng GTGD (lệch ≤ 1%, phần còn lại là dịch vụ khác)', { metricType: 'parent_child_match', parentKpiColumn: 'GTGD_TY_DONG', childSumExpression: 'SUM(GTGD_CHUYEN_TIEN) + SUM(GTGD_THANH_TOAN) + SUM(GTGD_NAP_RUT)', tolerancePct: 1 }, 99.4, 99, 97, OWNER.ANH, 0, '09:38'),
  rule('ds-021', 'completeness', 'KPI GTGD - Đủ ngày trong tháng', 'Báo cáo nguồn phải đủ mọi ngày của tháng', { metricType: 'time_coverage', timeColumn: 'NGAY_GD', granularity: 'month', minCoveragePct: 100 }, 100, 100, 96, OWNER.ANH, 0, '09:38'),
  rule('ds-022', 'accuracy', 'KPI CT - Biến động ≤ 25%', 'GTGD chuyển tiền không biến động quá 25%', { metricType: 'kpi_variance', maxVariancePct: 25, column: 'GTGD_CHUYEN_TIEN' }, 95.2, 90, 80, OWNER.ANH, 0, '09:39'),
  rule('ds-023', 'accuracy', 'KPI TT - Biến động ≤ 25%', 'GTGD thanh toán không biến động quá 25%', { metricType: 'kpi_variance', maxVariancePct: 25, column: 'GTGD_THANH_TOAN' }, 97.1, 90, 80, OWNER.ANH, 0, '09:39'),
  rule('ds-024', 'accuracy', 'KPI NR - Biến động ≤ 30%', 'GTGD nạp rút biến động mạnh theo chương trình khuyến mại', { metricType: 'kpi_variance', maxVariancePct: 30, column: 'GTGD_NAP_RUT' }, 93.8, 90, 80, OWNER.ANH, 0, '09:39'),
  rule('ds-025', 'accuracy', 'KPI MAU - Biến động ≤ 15%', 'Số khách hàng hoạt động không biến động quá 15%', { metricType: 'kpi_variance', maxVariancePct: 15, column: 'SL_KH_HOAT_DONG' }, 98.2, 90, 80, OWNER.ANH, 0, '09:43'),
  rule('ds-025', 'completeness', 'KPI MAU - Đủ ngày trong tháng', 'Báo cáo nguồn phải đủ mọi ngày của tháng', { metricType: 'time_coverage', timeColumn: 'NGAY_GD', granularity: 'month', minCoveragePct: 100 }, 100, 100, 96, OWNER.ANH, 0, '09:43'),
]

const ruleId = (tableId: string, name: string) => {
  const r = mockRules.find(x => x.tableId === tableId && x.name.includes(name))
  if (!r) throw new Error(`Không thấy rule ${name}`)
  return r
}

// ════════════════════════════════════════════════════════════════════════════
// Mẫu quy tắc, hồ sơ cột, hồ sơ bảng
// ════════════════════════════════════════════════════════════════════════════

const TPL_CREATED = '2026-05-12T09:00:00'
const TPL_UPDATED = at(21, '16:10')
export const mockRuleTemplates: RuleTemplate[] = [
  { id: 'tmpl-001', name: 'Cột bắt buộc không null', dimension: 'completeness', description: 'Tỷ lệ bản ghi có giá trị phải đạt ngưỡng', category: 'Null check', usageCount: 31, metricConfig: { metricType: 'not_null', column: '' }, threshold: { warning: 100, critical: 99.9 }, createdAt: TPL_CREATED, updatedAt: TPL_UPDATED, createdBy: 'Hệ thống' },
  { id: 'tmpl-002', name: 'Bắt buộc theo điều kiện', dimension: 'completeness', description: 'Cột phải có giá trị khi bản ghi thoả điều kiện nghiệp vụ', category: 'Conditional', usageCount: 4, metricConfig: { metricType: 'conditional_not_null', column: '', condition: '' }, threshold: { warning: 99.5, critical: 98 }, createdAt: TPL_CREATED, updatedAt: TPL_UPDATED, createdBy: 'Hệ thống' },
  { id: 'tmpl-003', name: 'Tỷ lệ điền tối thiểu', dimension: 'completeness', description: 'Ít nhất X% bản ghi có giá trị', category: 'Coverage', usageCount: 6, metricConfig: { metricType: 'fill_rate', column: '', minFillPct: 98 }, threshold: { warning: 98, critical: 96 }, createdAt: TPL_CREATED, updatedAt: TPL_UPDATED, createdBy: 'Hệ thống' },
  { id: 'tmpl-004', name: 'Số dòng phân vùng trong ngưỡng', dimension: 'completeness', description: 'Số dòng của PARTITION_DATE mới nằm trong khoảng [min, max]', category: 'Volume', usageCount: 8, metricConfig: { metricType: 'row_count', minRows: 0, maxRows: 0 }, threshold: { warning: 100, critical: 95 }, createdAt: TPL_CREATED, updatedAt: TPL_UPDATED, createdBy: 'Hệ thống' },
  { id: 'tmpl-005', name: 'Đủ phân vùng liên tục', dimension: 'completeness', description: 'Không thiếu PARTITION_DATE trong N ngày gần nhất', category: 'Partition', usageCount: 5, metricConfig: { metricType: 'time_coverage', timeColumn: 'PARTITION_DATE', granularity: 'day', coverageDays: 30, minCoveragePct: 100 }, threshold: { warning: 100, critical: 96 }, createdAt: TPL_CREATED, updatedAt: TPL_UPDATED, createdBy: 'Hệ thống' },
  { id: 'tmpl-006', name: 'Định dạng email', dimension: 'validity', description: 'Email đúng định dạng user@domain', category: 'Format', usageCount: 2, metricConfig: { metricType: 'format_regex', column: '', pattern: '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$' }, threshold: { warning: 98, critical: 95 }, createdAt: TPL_CREATED, updatedAt: TPL_UPDATED, createdBy: 'Hệ thống' },
  { id: 'tmpl-007', name: 'Định dạng số thuê bao mã hoá SHA-256', dimension: 'validity', description: 'Số thuê bao lưu dạng mã hoá SHA-256, 64 ký tự hex', category: 'Format', usageCount: 6, metricConfig: { metricType: 'format_regex', column: '', pattern: '^[0-9a-f]{64}$' }, threshold: { warning: 99.5, critical: 98 }, createdAt: TPL_CREATED, updatedAt: TPL_UPDATED, createdBy: 'Hệ thống' },
  { id: 'tmpl-008', name: 'Giá trị thuộc danh mục', dimension: 'validity', description: 'Giá trị cột phải thuộc tập giá trị hợp lệ', category: 'Domain', usageCount: 12, metricConfig: { metricType: 'allowed_values', column: '', allowedValues: [] }, threshold: { warning: 99.5, critical: 99 }, createdAt: TPL_CREATED, updatedAt: TPL_UPDATED, createdBy: 'Hệ thống' },
  { id: 'tmpl-009', name: 'Số tiền trong khoảng hạn mức', dimension: 'validity', description: 'Giá trị số nằm trong [min, max]', category: 'Range', usageCount: 5, metricConfig: { metricType: 'value_range', column: '', minValue: 0, maxValue: 500000000 }, threshold: { warning: 99.9, critical: 99 }, createdAt: TPL_CREATED, updatedAt: TPL_UPDATED, createdBy: 'Hệ thống' },
  { id: 'tmpl-010', name: 'PARTITION_DATE dạng yyyyMMdd', dimension: 'validity', description: 'Khoá phân vùng là chuỗi 8 chữ số', category: 'Format', usageCount: 9, metricConfig: { metricType: 'format_regex', column: 'PARTITION_DATE', pattern: '^[0-9]{8}$' }, threshold: { warning: 100, critical: 99.9 }, createdAt: TPL_CREATED, updatedAt: TPL_UPDATED, createdBy: 'Hệ thống' },
  { id: 'tmpl-011', name: 'Thời điểm phản hồi sau yêu cầu', dimension: 'consistency', description: 'response_date ≥ request_date', category: 'Date order', usageCount: 4, metricConfig: { metricType: 'custom_expression', expression: 'response_date >= request_date' }, threshold: { warning: 99.5, critical: 99 }, createdAt: TPL_CREATED, updatedAt: TPL_UPDATED, createdBy: 'Hệ thống' },
  { id: 'tmpl-012', name: 'Tổng chi tiết khớp tổng hợp', dimension: 'consistency', description: 'Tổng các dòng chi tiết bằng giá trị tổng hợp', category: 'Aggregation', usageCount: 2, metricConfig: { metricType: 'custom_expression', expression: 'ABS(SUM(col_chitiet) - MAX(col_tonghop)) / NULLIF(MAX(col_tonghop), 0) * 100 <= 0.01' }, threshold: { warning: 99.9, critical: 99.5 }, createdAt: TPL_CREATED, updatedAt: TPL_UPDATED, createdBy: 'Hệ thống' },
  { id: 'tmpl-013', name: 'Khoá ngoại tồn tại ở bảng tham chiếu', dimension: 'consistency', description: 'Giá trị phải có trong bảng tham chiếu', category: 'Referential', usageCount: 2, metricConfig: { metricType: 'referential_integrity', column: '', refTable: '', refColumn: '' }, threshold: { warning: 99.5, critical: 99 }, createdAt: TPL_CREATED, updatedAt: TPL_UPDATED, createdBy: 'Hệ thống' },
  { id: 'tmpl-014', name: 'Giữ đúng kiểu dữ liệu', dimension: 'consistency', description: 'Kiểu cột không đổi sau khi sửa job', category: 'Schema', usageCount: 1, metricConfig: { metricType: 'fixed_datatype', column: '', dataType: 'DECIMAL' }, threshold: { warning: 100, critical: 100 }, createdAt: TPL_CREATED, updatedAt: TPL_UPDATED, createdBy: 'Hệ thống' },
  { id: 'tmpl-015', name: 'Đối soát tổng với bảng nguồn', dimension: 'accuracy', description: 'SUM cột báo cáo khớp SUM cột nguồn trong dung sai', category: 'Reconciliation', usageCount: 3, metricConfig: { metricType: 'aggregate_reconciliation', tolerancePct: 0.1 }, threshold: { warning: 99.9, critical: 99.5 }, createdAt: TPL_CREATED, updatedAt: TPL_UPDATED, createdBy: 'Hệ thống' },
  { id: 'tmpl-016', name: 'Khoá chính không trùng', dimension: 'uniqueness', description: 'Cột khoá không có giá trị trùng lặp', category: 'Primary key', usageCount: 14, metricConfig: { metricType: 'duplicate_single', column: '' }, threshold: { warning: 100, critical: 99.99 }, createdAt: TPL_CREATED, updatedAt: TPL_UPDATED, createdBy: 'Hệ thống' },
  { id: 'tmpl-017', name: 'Biến động số dòng', dimension: 'completeness', description: 'Số dòng không lệch quá X% so với trung bình N phân vùng trước', category: 'Volume', usageCount: 2, metricConfig: { metricType: 'volume_change', lookbackPeriod: 7, maxChangePct: 25 }, threshold: { warning: 95, critical: 85 }, createdAt: TPL_CREATED, updatedAt: TPL_UPDATED, createdBy: 'Hệ thống' },
  { id: 'tmpl-018', name: 'Tổ hợp cột duy nhất', dimension: 'uniqueness', description: 'Tổ hợp các cột phải duy nhất', category: 'Composite key', usageCount: 2, metricConfig: { metricType: 'duplicate_composite', columns: [] }, threshold: { warning: 99.99, critical: 99.9 }, createdAt: TPL_CREATED, updatedAt: TPL_UPDATED, createdBy: 'Hệ thống' },
  { id: 'tmpl-019', name: 'Giá trị trung bình trong khoảng', dimension: 'accuracy', description: 'Thống kê (mean, p50…) của cột nằm trong khoảng kỳ vọng', category: 'Statistics', usageCount: 1, metricConfig: { metricType: 'statistics_bound', column: '', statisticType: 'mean' }, threshold: { warning: 100, critical: 95 }, createdAt: TPL_CREATED, updatedAt: TPL_UPDATED, createdBy: 'Hệ thống' },
  { id: 'tmpl-020', name: 'Tỷ lệ bản ghi thoả biểu thức', dimension: 'accuracy', description: 'Ít nhất X% bản ghi thoả biểu thức SQL', category: 'Expression', usageCount: 1, metricConfig: { metricType: 'expression_pct', expression: '', minPassPct: 99.5 }, threshold: { warning: 99.5, critical: 98 }, createdAt: TPL_CREATED, updatedAt: TPL_UPDATED, createdBy: 'Hệ thống' },
  { id: 'tmpl-021', name: 'Phân vùng sẵn sàng đúng giờ', dimension: 'timeliness', description: 'Tỷ lệ ngày ghi xong phân vùng D-1 trước giờ cam kết', category: 'SLA', usageCount: 11, metricConfig: { metricType: 'on_time', column: 'PARTITION_DATE', slaTime: '06:00', alertWindowMinutes: 30 }, threshold: { warning: 95, critical: 90 }, createdAt: TPL_CREATED, updatedAt: TPL_UPDATED, createdBy: 'Hệ thống' },
  { id: 'tmpl-022', name: 'Dữ liệu mới (Freshness)', dimension: 'timeliness', description: 'Bản ghi mới nhất không cũ quá N giờ', category: 'Freshness', usageCount: 4, metricConfig: { metricType: 'freshness', column: '', maxAge: 26, maxAgeUnit: 'hours' }, threshold: { warning: 100, critical: 95 }, createdAt: TPL_CREATED, updatedAt: TPL_UPDATED, createdBy: 'Hệ thống' },
]

export const mockColumnProfiles: ColumnProfileTemplate[] = [
  { id: 'cpf-001', name: 'Cột mã yêu cầu / khoá giao dịch', description: 'Bắt buộc, không trùng trong phân vùng', columnKeywords: ['REQUEST_ID', 'PAYMENT_ID', 'TRANS_ID'], metricTemplateIds: ['tmpl-001', 'tmpl-016'], usageCount: 11, createdAt: '2026-05-14T10:00:00', updatedAt: at(30, '11:00') },
  { id: 'cpf-002', name: 'Cột thời điểm giao dịch', description: 'Bắt buộc, phản hồi sau yêu cầu, dữ liệu mới', columnKeywords: ['REQUEST_DATE', 'REQUEST_TIME', 'RESPONSE_DATE'], metricTemplateIds: ['tmpl-001', 'tmpl-011', 'tmpl-022'], usageCount: 9, createdAt: '2026-05-14T10:00:00', updatedAt: at(30, '11:00') },
  { id: 'cpf-003', name: 'Cột số tiền', description: 'Bắt buộc, trong hạn mức, trung bình hợp lý', columnKeywords: ['TRANS_AMOUNT', 'FINAL_AMOUNT', 'AMOUNT'], metricTemplateIds: ['tmpl-001', 'tmpl-009', 'tmpl-019'], usageCount: 7, createdAt: '2026-05-20T10:00:00', updatedAt: at(30, '11:00') },
  { id: 'cpf-004', name: 'Cột trạng thái', description: 'Bắt buộc, thuộc danh mục trạng thái', columnKeywords: ['TRANS_STATUS', 'MOBILE_STATUS', 'ACCOUNT_STATUS', 'STATUS'], metricTemplateIds: ['tmpl-001', 'tmpl-008'], usageCount: 10, createdAt: '2026-05-20T10:00:00', updatedAt: at(30, '11:00') },
  { id: 'cpf-005', name: 'Cột email', description: 'Đúng định dạng email', columnKeywords: ['EMAIL'], metricTemplateIds: ['tmpl-006'], usageCount: 2, createdAt: '2026-06-02T10:00:00', updatedAt: at(45, '11:00') },
  { id: 'cpf-006', name: 'Cột số thuê bao', description: 'Mã hoá SHA-256, 64 ký tự hex', columnKeywords: ['MSISDN', 'ISDN', 'CUST_MSISDN'], metricTemplateIds: ['tmpl-001', 'tmpl-007'], usageCount: 9, createdAt: '2026-06-02T10:00:00', updatedAt: at(45, '11:00') },
  { id: 'cpf-007', name: 'Cột khoá phân vùng', description: 'PARTITION_DATE dạng yyyyMMdd, đủ phân vùng', columnKeywords: ['PARTITION_DATE'], metricTemplateIds: ['tmpl-010', 'tmpl-005'], usageCount: 9, createdAt: '2026-05-12T10:00:00', updatedAt: at(30, '11:00') },
  { id: 'cpf-008', name: 'Cột mã định danh khách hàng', description: 'Bắt buộc, không trùng', columnKeywords: ['CUST_ID', 'MOBILE_ID', 'MONEY_SRC_ID', 'TOKEN_ID'], metricTemplateIds: ['tmpl-001', 'tmpl-016'], usageCount: 8, createdAt: '2026-05-12T10:00:00', updatedAt: at(30, '11:00') },
]

export const mockTableProfiles: TableProfileTemplate[] = [
  { id: 'tpf-001', name: 'Bảng giao dịch append theo ngày', description: 'Bảng log giao dịch phân vùng PARTITION_DATE: số dòng, biến động, đủ phân vùng, đúng giờ + cột mã yêu cầu, thời điểm, số tiền', tableType: 'source', mode: 'append', partition: 'daily', tableMetricTemplateIds: ['tmpl-004', 'tmpl-017', 'tmpl-005', 'tmpl-021'], columnProfileIds: ['cpf-001', 'cpf-002', 'cpf-003', 'cpf-004', 'cpf-007'], usageCount: 8, createdAt: '2026-05-25T09:00:00', updatedAt: at(18, '14:00') },
  { id: 'tpf-002', name: 'Bảng ảnh chụp (snapshot) overwrite', description: 'Bảng ghi đè hằng ngày: số dòng, đúng giờ + cột khoá khách hàng, trạng thái', tableType: 'source', mode: 'overwrite', partition: 'none', tableMetricTemplateIds: ['tmpl-004', 'tmpl-022'], columnProfileIds: ['cpf-008', 'cpf-004', 'cpf-006'], usageCount: 8, createdAt: '2026-05-25T09:00:00', updatedAt: at(18, '14:00') },
  { id: 'tpf-003', name: 'Báo cáo theo phiếu PYC', description: 'Bảng báo cáo overwrite theo ngày: đối soát tổng với nguồn, số dòng, có dữ liệu trước giờ gửi', tableType: 'report', mode: 'overwrite', partition: 'daily', tableMetricTemplateIds: ['tmpl-015', 'tmpl-021'], columnProfileIds: ['cpf-007'], usageCount: 3, createdAt: '2026-06-10T09:00:00', updatedAt: at(25, '14:00') },
  { id: 'tpf-004', name: 'Bảng phân vùng ngày, overwrite', description: 'Bảng ghi đè từng phân vùng: số dòng, đủ phân vùng, đúng giờ', tableType: 'source', mode: 'overwrite', partition: 'daily', tableMetricTemplateIds: ['tmpl-004', 'tmpl-005', 'tmpl-021'], columnProfileIds: ['cpf-006', 'cpf-007'], usageCount: 1, createdAt: '2026-06-20T09:00:00', updatedAt: at(25, '14:00') },
  { id: 'tpf-005', name: 'Chỉ tiêu KPI tháng', description: 'Biến động so kỳ trước, khớp cha - con, đủ ngày trong tháng', tableType: 'kpi', mode: 'overwrite', partition: 'monthly', tableMetricTemplateIds: ['tmpl-005'], columnProfileIds: [], usageCount: 5, createdAt: '2026-07-01T09:00:00', updatedAt: at(25, '14:00') },
]

// ════════════════════════════════════════════════════════════════════════════
// Lịch chạy kiểm tra chất lượng
// ════════════════════════════════════════════════════════════════════════════

const rulesOf = (id: string) => mockRules.filter(r => r.tableId === id).length
function sched(id: string, tableId: string, runTime: string, owner: string, lastRunStatus: Schedule['lastRunStatus'] = 'success', lastRunTime?: string): Schedule {
  return {
    id, name: `DQ_${T[tableId]} - Hằng ngày`, tableId, tableName: T[tableId], frequency: 'daily', runTime, daysOfWeek: [],
    status: 'active', nextRun: at(-1, runTime), lastRun: at(0, lastRunTime ?? runTime), lastRunStatus, rulesCount: rulesOf(tableId), owner,
  }
}

export const mockSchedules: Schedule[] = [
  sched('sch-002', 'ds-002', '07:15', OWNER.DUC_ANH),
  sched('sch-001', 'ds-001', '06:45', OWNER.HA),
  sched('sch-003', 'ds-003', '07:35', OWNER.DUC_ANH),
  sched('sch-004', 'ds-004', '08:10', OWNER.DUC_ANH),
  sched('sch-005', 'ds-005', '05:30', OWNER.NAM),
  sched('sch-006', 'ds-006', '05:25', OWNER.NAM),
  sched('sch-007', 'ds-007', '05:15', OWNER.NAM),
  sched('sch-008', 'ds-008', '05:40', OWNER.NAM),
  sched('sch-009', 'ds-009', '05:45', OWNER.NAM),
  sched('sch-019', 'ds-010', '05:45', OWNER.NAM),
  sched('sch-020', 'ds-011', '05:45', OWNER.NAM),
  sched('sch-010', 'ds-012', '05:50', OWNER.HA),
  sched('sch-011', 'ds-013', '05:50', OWNER.HA, 'partial', '06:38'),
  sched('sch-012', 'ds-015', '06:00', OWNER.HA),
  sched('sch-021', 'ds-016', '06:00', OWNER.HA),
  sched('sch-022', 'ds-017', '06:00', OWNER.HA),
  sched('sch-013', 'ds-014', '06:00', OWNER.HA),
  sched('sch-014', 'ds-018', '07:45', OWNER.HA),
  sched('sch-015', 'ds-019', '08:30', OWNER.DUC_ANH),
  sched('sch-016', 'ds-020', '09:05', OWNER.HA),
  sched('sch-017', 'ds-021', '09:35', OWNER.ANH),
  sched('sch-023', 'ds-022', '09:35', OWNER.ANH),
  sched('sch-024', 'ds-023', '09:35', OWNER.ANH),
  sched('sch-025', 'ds-024', '09:35', OWNER.ANH),
  sched('sch-026', 'ds-025', '09:40', OWNER.ANH),
  { id: 'sch-018', name: 'DQ_L1_BCCS_TRANS_GW1 - Chạy lại sau nạp bù', tableId: 'ds-013', tableName: T['ds-013'], frequency: 'custom', cronExpression: '0 0/30 6-9 * * ?', daysOfWeek: [], status: 'paused', nextRun: '', lastRun: at(0, '06:38'), lastRunStatus: 'success', rulesCount: rulesOf('ds-013'), owner: OWNER.HA },
]

// ════════════════════════════════════════════════════════════════════════════
// Vấn đề & sự cố
// ════════════════════════════════════════════════════════════════════════════

const R_CUSTCODE = ruleId(TX, 'customer_code_vt')
const R_MSISDN = ruleId(TX, 'msisdn đúng định dạng')
const R_FINAL = ruleId(TX, 'final_amount')
const R_GW1_SLA = ruleId('ds-013', 'trước 05:30')
const R_DS_BCCS = ruleId('ds-020', 'Chênh lệch tiền')
const R_KC_FILL = ruleId('ds-004', 'latched_channel ≥')
const R_KC_SLA = ruleId('ds-004', 'trước 08:00')
const R_IDNO = ruleId('ds-002', 'id_no 9 hoặc 12')
const R_TX_VOL = ruleId(TX, 'Biến động số dòng')
const R_OCS_DUP = ruleId('ds-015', 'không trùng')
const R_BCKH_SLA = ruleId('ds-019', 'trước 08:30')
const R_KPI_NR = ruleId('ds-024', 'Biến động')

export const mockIssues: Issue[] = [
  {
    id: 'iss-001', title: 'customer_code_vt thiếu 1,26% - L2_VTM_TRANSACTION_GROUP_V02',
    description: `Phân vùng ${pd(4)} có 131.196 / 10.412.386 giao dịch không có customer_code_vt (ngưỡng điền 99%). Tập trung ở PARTITION_SOURCE = 'ETC' và 'KPP'.`,
    severity: 'medium', status: 'in_progress', tableId: TX, tableName: T[TX], dimension: 'completeness', ruleId: R_CUSTCODE.id, ruleName: R_CUSTCODE.name,
    detectedAt: at(3, '06:51'), assignedTo: OWNER.HUY,
    timeline: [
      { id: 'e1', type: 'created', user: 'Hệ thống', content: `Rule "${R_CUSTCODE.name}" đạt 98,74% < ngưỡng cảnh báo 99%`, timestamp: at(3, '06:51') },
      { id: 'e2', type: 'assigned', user: OWNER.HA, content: `Giao ${OWNER.HUY} kiểm tra nguồn`, timestamp: at(3, '08:40') },
      { id: 'e3', type: 'comment', user: OWNER.HUY, content: 'Giao dịch ETC của chủ xe chưa có ví và đơn hàng KPP của đại lý không mang mã KH. Đề xuất bổ sung bước ghép L1_BANKPLUS_CUST_MOBILE theo msisdn trong JOB_L2_VTM_TRANSACTION_GROUP_V02.', timestamp: at(2, '15:12') },
      { id: 'e4', type: 'status_changed', user: OWNER.HUY, content: 'Chuyển trạng thái sang Đang xử lý', timestamp: at(2, '15:13') },
    ],
  },
  {
    id: 'iss-002', title: 'msisdn sai định dạng 0,88% - L2_VTM_TRANSACTION_GROUP_V02',
    description: 'Khoảng 91.600 giao dịch có msisdn không đúng chuỗi mã hoá 64 ký tự hex (chưa qua bước mã hoá hoặc dính khoảng trắng), chủ yếu từ cổng KPP.',
    severity: 'low', status: 'assigned', tableId: TX, tableName: T[TX], dimension: 'validity', ruleId: R_MSISDN.id, ruleName: R_MSISDN.name,
    detectedAt: at(1, '06:50'), assignedTo: OWNER.HUY,
    timeline: [
      { id: 'e1', type: 'created', user: 'Hệ thống', content: `Rule "${R_MSISDN.name}" đạt 99,12% < ngưỡng cảnh báo 99,5%`, timestamp: at(1, '06:50') },
      { id: 'e2', type: 'assigned', user: OWNER.HA, content: `Giao ${OWNER.HUY}, gộp xử lý cùng iss-001 (cùng nguồn KPP)`, timestamp: at(1, '09:05') },
    ],
  },
  {
    id: 'iss-003', title: 'final_amount lệch công thức với giao dịch hoàn voucher một phần',
    description: '1,08% giao dịch có final_amount ≠ trans_amount + customer_fee - discount - voucher_amount. Toàn bộ là giao dịch hoàn voucher một phần (voucher_status = 2).',
    severity: 'medium', status: 'pending_review', tableId: TX, tableName: T[TX], dimension: 'consistency', ruleId: R_FINAL.id, ruleName: R_FINAL.name,
    detectedAt: at(6, '06:50'), assignedTo: OWNER.HA,
    timeline: [
      { id: 'e1', type: 'created', user: 'Hệ thống', content: `Rule "${R_FINAL.name}" đạt 98,92% < ngưỡng cảnh báo 99%`, timestamp: at(6, '06:50') },
      { id: 'e2', type: 'assigned', user: OWNER.HA, content: 'Tự nhận xử lý', timestamp: at(6, '08:30') },
      { id: 'e3', type: 'comment', user: OWNER.HA, content: 'Job đang trừ voucher_amount gốc thay vì số đã hoàn. Đã sửa node tính final_amount trên SQLWF, chờ duyệt job và chạy lại 3 phân vùng gần nhất.', timestamp: at(4, '16:20') },
      { id: 'e4', type: 'status_changed', user: OWNER.HA, content: 'Chuyển sang Chờ xét duyệt', timestamp: at(4, '16:21') },
    ],
  },
  {
    id: 'iss-004', title: 'L1_BCCS_TRANS_GW1 sẵn sàng trễ hạn 05:30 (4/30 ngày)',
    description: `Phân vùng ${pd(1)} ghi xong lúc 06:34, trễ 64 phút. Trong 30 ngày có 4 ngày trễ, đều trên luồng chung Pentaho máy .12.`,
    severity: 'high', status: 'in_progress', tableId: 'ds-013', tableName: T['ds-013'], dimension: 'timeliness', ruleId: R_GW1_SLA.id, ruleName: R_GW1_SLA.name,
    detectedAt: at(0, '06:00'), assignedTo: OWNER.NAM,
    timeline: [
      { id: 'e1', type: 'created', user: 'Hệ thống', content: `Quá 05:30 chưa có phân vùng ${pd(1)}`, timestamp: at(0, '06:00') },
      { id: 'e2', type: 'assigned', user: OWNER.HA, content: `Chuyển ${OWNER.NAM} (DE) kiểm tra luồng đồng bộ`, timestamp: at(0, '06:12') },
      { id: 'e3', type: 'comment', user: OWNER.NAM, content: 'Bước kéo dữ liệu cụm 2 chờ lock bảng nguồn, chạy lại lúc 06:20 thành công. Đang đề xuất tách khỏi luồng chung sang Rundeck chạy 04:30.', timestamp: at(0, '06:45') },
    ],
  },
  {
    id: 'iss-005', title: 'Đối soát BCCS: tiền cổng lệch L2 0,07% (PROCESS_CODE 410000)',
    description: 'TONG_TIEN_GW lớn hơn TONG_TIEN_L2 khoảng 1,9 tỷ đồng ở nhóm rút tiền về ngân hàng, do phân vùng L1_BCCS_TRANS_GW1 về trễ khi job đối soát chạy lần 1.',
    severity: 'medium', status: 'assigned', tableId: 'ds-020', tableName: T['ds-020'], dimension: 'accuracy', ruleId: R_DS_BCCS.id, ruleName: R_DS_BCCS.name,
    detectedAt: at(0, '09:10'), assignedTo: OWNER.HA,
    timeline: [
      { id: 'e1', type: 'created', user: 'Hệ thống', content: `Rule "${R_DS_BCCS.name}" đạt 99,82% < ngưỡng cảnh báo 99,9%`, timestamp: at(0, '09:10') },
      { id: 'e2', type: 'assigned', user: 'Hệ thống', content: `Tự gán chủ sở hữu báo cáo ${OWNER.HA}`, timestamp: at(0, '09:10') },
    ],
  },
  {
    id: 'iss-006', title: 'latched_channel thiếu 2,1% - L2_VTM_LATCHED_CHANNEL',
    description: 'Thuê bao kích hoạt trong ngày chưa nhận sự kiện AppsFlyer nên chưa chốt được kênh.',
    severity: 'low', status: 'new', tableId: 'ds-004', tableName: T['ds-004'], dimension: 'completeness', ruleId: R_KC_FILL.id, ruleName: R_KC_FILL.name,
    detectedAt: at(0, '08:12'),
    timeline: [
      { id: 'e1', type: 'created', user: 'Hệ thống', content: `Rule "${R_KC_FILL.name}" đạt 97,9% < ngưỡng cảnh báo 98%`, timestamp: at(0, '08:12') },
    ],
  },
  {
    id: 'iss-007', title: 'L2_VTM_LATCHED_CHANNEL trễ 08:00 do AppsFlyer đổ dữ liệu chậm',
    description: 'Phân vùng ghi xong 08:41. Nhà cung cấp AppsFlyer trả file trễ 50 phút.',
    severity: 'low', status: 'resolved', tableId: 'ds-004', tableName: T['ds-004'], dimension: 'timeliness', ruleId: R_KC_SLA.id, ruleName: R_KC_SLA.name,
    detectedAt: at(5, '08:30'), assignedTo: OWNER.DUC_ANH, resolvedAt: at(5, '10:05'),
    timeline: [
      { id: 'e1', type: 'created', user: 'Hệ thống', content: 'Quá 08:00 chưa có phân vùng D-1', timestamp: at(5, '08:30') },
      { id: 'e2', type: 'assigned', user: 'Hệ thống', content: `Tự gán ${OWNER.DUC_ANH}`, timestamp: at(5, '08:30') },
      { id: 'e3', type: 'resolved', user: OWNER.DUC_ANH, content: 'Đã có dữ liệu lúc 08:41, chạy lại DQ đạt. Đóng sự cố, theo dõi tiếp với nhà cung cấp.', timestamp: at(5, '10:05') },
    ],
  },
  {
    id: 'iss-008', title: 'id_no sai độ dài 0,62% - L2_VTM_CUSTOMER',
    description: 'Số giấy tờ có ký tự trắng đầu cuối hoặc hộ chiếu bị gán id_type = CCCD.',
    severity: 'low', status: 'in_progress', tableId: 'ds-002', tableName: T['ds-002'], dimension: 'validity', ruleId: R_IDNO.id, ruleName: R_IDNO.name,
    detectedAt: at(9, '07:20'), assignedTo: OWNER.DUC_ANH,
    timeline: [
      { id: 'e1', type: 'created', user: 'Hệ thống', content: `Rule "${R_IDNO.name}" đạt 99,38% < ngưỡng cảnh báo 99,5%`, timestamp: at(9, '07:20') },
      { id: 'e2', type: 'assigned', user: OWNER.DUC_ANH, content: 'Tự nhận xử lý', timestamp: at(9, '09:00') },
      { id: 'e3', type: 'comment', user: OWNER.DUC_ANH, content: 'Đã thêm trim(id_no) trong job, còn 0,2% là hộ chiếu cần BankPlus sửa id_type tại nguồn. Đã gửi đầu mối BankPlus.', timestamp: at(7, '14:30') },
    ],
  },
  {
    id: 'iss-009', title: 'Số giao dịch phân vùng giảm 18% so với trung bình 7 ngày',
    description: 'Cổng SPI gián đoạn 2 giờ, giao dịch nạp tiền điện thoại không về L1_SPI_OCS_TRANS_GW.',
    severity: 'high', status: 'resolved', tableId: TX, tableName: T[TX], dimension: 'completeness', ruleId: R_TX_VOL.id, ruleName: R_TX_VOL.name,
    detectedAt: at(12, '06:50'), assignedTo: OWNER.HA, resolvedAt: at(12, '11:40'),
    timeline: [
      { id: 'e1', type: 'created', user: 'Hệ thống', content: 'Số dòng 8.512.904, giảm 18% so với trung bình 7 ngày (10.381.220)', timestamp: at(12, '06:50') },
      { id: 'e2', type: 'assigned', user: OWNER.HA, content: `Phối hợp ${OWNER.NAM} kiểm tra cổng SPI`, timestamp: at(12, '07:05') },
      { id: 'e3', type: 'comment', user: OWNER.NAM, content: 'Đã nạp bù file SPI từ 01:00 - 03:00 vào L1_SPI_OCS_TRANS_GW.', timestamp: at(12, '10:20') },
      { id: 'e4', type: 'resolved', user: OWNER.HA, content: 'Chạy lại JOB_L2_VTM_TRANSACTION_GROUP_V02, số dòng 10.297.553. DQ đạt.', timestamp: at(12, '11:40') },
    ],
  },
  {
    id: 'iss-010', title: 'request_id trùng 0,01% - L1_SPI_OCS_TRANS_GW',
    description: 'Giao dịch hoàn tiền dùng lại request_id gốc.',
    severity: 'low', status: 'closed', tableId: 'ds-015', tableName: T['ds-015'], dimension: 'uniqueness', ruleId: R_OCS_DUP.id, ruleName: R_OCS_DUP.name,
    detectedAt: at(24, '06:02'), assignedTo: OWNER.HA, resolvedAt: at(21, '15:00'),
    timeline: [
      { id: 'e1', type: 'created', user: 'Hệ thống', content: '231 request_id trùng trong phân vùng', timestamp: at(24, '06:02') },
      { id: 'e2', type: 'comment', user: OWNER.HA, content: 'Bản ghi hoàn mang trans_type = REVERT, đổi khoá duy nhất thành (request_id, trans_type).', timestamp: at(22, '10:30') },
      { id: 'e3', type: 'resolved', user: OWNER.HA, content: 'Cập nhật rule, các lần chạy sau đạt 100%.', timestamp: at(21, '15:00') },
    ],
  },
  {
    id: 'iss-011', title: 'RPT_VTM_KH_MOI_NGAY có dữ liệu sau 08:30',
    description: 'Báo cáo ghi xong 08:52 do chờ L2_VTM_LATCHED_CHANNEL.',
    severity: 'medium', status: 'resolved', tableId: 'ds-019', tableName: T['ds-019'], dimension: 'timeliness', ruleId: R_BCKH_SLA.id, ruleName: R_BCKH_SLA.name,
    detectedAt: at(5, '08:45'), assignedTo: OWNER.DUC_ANH, resolvedAt: at(5, '09:20'),
    timeline: [
      { id: 'e1', type: 'created', user: 'Hệ thống', content: 'Quá 08:30 chưa có dữ liệu báo cáo', timestamp: at(5, '08:45') },
      { id: 'e2', type: 'resolved', user: OWNER.DUC_ANH, content: 'Báo cáo có dữ liệu 08:52, đã gửi mail cho đơn vị lúc 09:00.', timestamp: at(5, '09:20') },
    ],
  },
  {
    id: 'iss-012', title: 'KPI_VTM_GTGD_NAP_RUT tăng 27% so với tháng trước',
    description: `Kỳ ${month(1)} tăng 27%, gần ngưỡng 30%.`,
    severity: 'low', status: 'closed', tableId: 'ds-024', tableName: T['ds-024'], dimension: 'accuracy', ruleId: R_KPI_NR.id, ruleName: R_KPI_NR.name,
    detectedAt: at(14, '09:39'), assignedTo: OWNER.ANH, resolvedAt: at(13, '10:15'),
    timeline: [
      { id: 'e1', type: 'created', user: 'Hệ thống', content: 'Biến động 27% so với kỳ trước', timestamp: at(14, '09:39') },
      { id: 'e2', type: 'resolved', user: OWNER.ANH, content: 'Xác nhận với nghiệp vụ: chương trình hoàn tiền nạp ví cuối tháng. Không phải lỗi dữ liệu.', timestamp: at(13, '10:15') },
    ],
  },
]

// ════════════════════════════════════════════════════════════════════════════
// Thông báo
// ════════════════════════════════════════════════════════════════════════════

const BODY = 'Hệ thống DQ phát hiện vấn đề chất lượng dữ liệu:\n\n• Bảng: {{table}}\n• Chiều dữ liệu: {{dimension}}\n• Mức độ: {{severity}}\n• Điểm chất lượng: {{score}}/100 (ngưỡng: {{threshold}})\n• Phát hiện lúc: {{detected_at}}\n\nXem chi tiết và xử lý trên hệ thống DQ.\n\nTrân trọng,\nHệ thống Data Quality'
export const mockNotifications: NotificationConfig[] = [
  { id: 'notif-001', name: 'Telegram - Nhóm cảnh báo DQ Viettel Money', type: 'telegram', recipients: ['DQ - Cảnh báo VTM (nhóm)'], triggerOn: ['critical', 'warning'], tables: ['ds-001', 'ds-002', 'ds-012', 'ds-013', 'ds-014', 'ds-015', 'ds-016', 'ds-017'], isActive: true, notifyDownstream: true, digestEnabled: true, digestIntervalMinutes: 15 },
  { id: 'notif-002', name: 'Email - BDA Thanh toán', type: 'email', recipients: ['hant86@viettel.com.vn', 'huyvq9@viettel.com.vn'], triggerOn: ['critical', 'warning', 'resolved'], tables: ['ds-001', 'ds-018', 'ds-020'], isActive: true, notifyDownstream: true, emailSubject: '[DQ][{{severity}}] {{table}} - {{dimension}}', emailBody: `Kính gửi nhóm BDA Thanh toán,\n\n${BODY}` },
  { id: 'notif-003', name: 'Email - BDA Khách hàng', type: 'email', recipients: ['anhpd27@viettel.com.vn'], triggerOn: ['critical', 'warning'], tables: ['ds-002', 'ds-003', 'ds-004', 'ds-019'], isActive: true, emailSubject: '[DQ][{{severity}}] {{table}} - {{dimension}}', emailBody: `Kính gửi nhóm BDA Khách hàng,\n\n${BODY}` },
  { id: 'notif-004', name: 'Email - DE trực vận hành L1', type: 'email', recipients: ['namlh14@viettel.com.vn', 'toanld3@viettel.com.vn'], triggerOn: ['critical'], tables: ['ds-005', 'ds-006', 'ds-007', 'ds-008', 'ds-009', 'ds-010', 'ds-011', 'ds-012', 'ds-013'], isActive: true, emailSubject: '[DQ][CRITICAL] Bảng L1 {{table}} cần xử lý', emailBody: `Kính gửi DE trực vận hành,\n\n${BODY}` },
  { id: 'notif-005', name: 'Email - DA chỉ tiêu tháng', type: 'email', recipients: ['anhtn41@viettel.com.vn', 'linhdt52@viettel.com.vn'], triggerOn: ['critical', 'warning'], tables: ['ds-021', 'ds-022', 'ds-023', 'ds-024', 'ds-025'], isActive: true, emailSubject: '[DQ] Chỉ tiêu {{table}} biến động bất thường', emailBody: `Kính gửi nhóm DA,\n\n${BODY}` },
  { id: 'notif-006', name: 'Tổng hợp ngày - Kiểm soát nội bộ', type: 'email', recipients: ['nhungbth2@viettel.com.vn'], triggerOn: ['warning', 'critical', 'resolved'], tables: [], isActive: true, digestEnabled: true, digestIntervalMinutes: 1440, emailSubject: '[DQ Daily] Tổng hợp chất lượng dữ liệu ngày {{detected_at}}', emailBody: 'Kính gửi bộ phận Kiểm soát nội bộ,\n\nTổng hợp kết quả kiểm tra chất lượng dữ liệu trong ngày:\n\n• Bảng: {{table}}\n• Chiều: {{dimension}}\n• Mức độ: {{severity}}\n• Trạng thái: {{status}}\n\nTrân trọng,\nHệ thống Data Quality' },
  { id: 'notif-007', name: 'Webhook - Tạo phiếu Jira PTDL', type: 'webhook', recipients: ['http://10.60.152.31:8088/api/webhook/jira-ptdl'], triggerOn: ['critical'], tables: [], isActive: false },
]

// ════════════════════════════════════════════════════════════════════════════
// Ngưỡng
// ════════════════════════════════════════════════════════════════════════════

export const mockThresholds: ThresholdConfig[] = [
  { id: 'thr-g-1', dimension: 'completeness', warningThreshold: 95, criticalThreshold: 90, isGlobal: true },
  { id: 'thr-g-2', dimension: 'validity', warningThreshold: 95, criticalThreshold: 90, isGlobal: true },
  { id: 'thr-g-3', dimension: 'consistency', warningThreshold: 93, criticalThreshold: 85, isGlobal: true },
  { id: 'thr-g-4', dimension: 'uniqueness', warningThreshold: 98, criticalThreshold: 95, isGlobal: true },
  { id: 'thr-g-5', dimension: 'accuracy', warningThreshold: 93, criticalThreshold: 85, isGlobal: true },
  { id: 'thr-g-6', dimension: 'timeliness', warningThreshold: 90, criticalThreshold: 80, isGlobal: true },
  { id: 'thr-t-1', tableId: TX, tableName: T[TX], dimension: 'completeness', warningThreshold: 97, criticalThreshold: 94, isGlobal: false },
  { id: 'thr-t-2', tableId: TX, tableName: T[TX], dimension: 'uniqueness', warningThreshold: 99, criticalThreshold: 97, isGlobal: false },
  { id: 'thr-t-3', tableId: TX, tableName: T[TX], dimension: 'timeliness', warningThreshold: 95, criticalThreshold: 90, isGlobal: false },
  { id: 'thr-t-4', tableId: 'ds-020', tableName: T['ds-020'], dimension: 'accuracy', warningThreshold: 95, criticalThreshold: 90, isGlobal: false },
  { id: 'thr-t-5', tableId: 'ds-021', tableName: T['ds-021'], dimension: 'accuracy', warningThreshold: 92, criticalThreshold: 85, isGlobal: false },
]

// ════════════════════════════════════════════════════════════════════════════
// Kết quả phân tích (profiling): đọc phân vùng mới nhất hoặc toàn bảng snapshot
// ════════════════════════════════════════════════════════════════════════════

export const mockProfilingResults: ProfilingResult[] = SOURCE_TABLES.map((ds, i) => {
  const profiles = COLUMN_PROFILES[ds.name]
  const cells = ds.rowCount * profiles.length
  return {
    id: `pr-${ds.id.slice(3)}`, tableId: ds.id, tableName: ds.name,
    runAt: ds.lastProfiled!, status: 'completed' as const,
    totalRows: ds.rowCount, totalColumns: profiles.length,
    overallScore: ds.overallScore, dimensionScores: ds.dimensionScores,
    durationSeconds: Math.round(40 + cells / 2_600_000),
    columnProfiles: profiles,
  }
})

// ════════════════════════════════════════════════════════════════════════════
// Số liệu tổng quan và xu hướng
// ════════════════════════════════════════════════════════════════════════════

const openIssues = mockIssues.filter(i => !['resolved', 'closed'].includes(i.status))
export const mockDashboardStats: DashboardStats = {
  totalTables: mockDataSources.length,
  tablesMonitored: mockDataSources.filter(d => d.status === 'active').length,
  avgHealthScore: Math.round(mockDataSources.reduce((s, d) => s + d.overallScore, 0) / mockDataSources.length * 10) / 10,
  openIssues: openIssues.length,
  criticalIssues: openIssues.filter(i => i.severity === 'critical' || i.severity === 'high').length,
  rulesActive: mockRules.filter(r => r.status === 'active').length,
  lastUpdated: at(0, '09:44'),
}

// Điểm trung bình toàn hệ thống 30 ngày. Ngày thứ 22 trước: GW1 trễ hạn; ngày thứ 12 trước: cổng SPI gián đoạn 2 giờ (iss-009), hôm sau chạy bù; 3 ngày trước: customer_code_vt thiếu (iss-001)
const DAILY_SCORE = [93.4, 93.9, 92.8, 93.6, 94.1, 93.2, 92.9, 90.6, 92.7, 93.8, 93.5, 94.0, 94.3, 93.7, 93.1, 94.2, 94.6, 84.3, 89.8, 93.4, 94.0, 94.5, 93.9, 94.4, 93.6, 94.1, 91.2, 93.0, 94.3, 94.0]
const DAILY_ISSUES = [5, 4, 6, 4, 3, 5, 6, 9, 5, 3, 4, 3, 3, 2, 4, 3, 2, 14, 8, 3, 3, 2, 3, 3, 4, 3, 7, 4, 3, 4]
const TREND_SHIFT = mockDashboardStats.avgHealthScore - DAILY_SCORE[DAILY_SCORE.length - 1]
export const mockTrendData = DAILY_SCORE.map((score, i) => ({
  date: new Date(at(29 - i)).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }),
  score: Math.round((score + TREND_SHIFT) * 10) / 10,
  issues: DAILY_ISSUES[i],
}))

// Xu hướng theo chiều 12 tháng: cải thiện dần từ khi đưa vào giám sát
const DIM_TREND: Record<QualityDimension, number[]> = {
  completeness: [86, 87, 89, 88, 90, 91, 90, 92, 93, 92, 93, 92],
  validity: [87, 88, 88, 90, 89, 91, 92, 91, 93, 92, 93, 93],
  consistency: [84, 85, 87, 86, 88, 89, 88, 90, 91, 90, 91, 92],
  uniqueness: [97, 97, 98, 98, 98, 99, 98, 99, 99, 99, 99, 99],
  accuracy: [83, 85, 84, 86, 87, 88, 87, 89, 90, 88, 90, 89],
  timeliness: [82, 84, 86, 85, 88, 87, 89, 90, 91, 89, 92, 92],
}
export const mockDimensionTrend = Array.from({ length: 12 }, (_, i) => {
  const [y, m] = month(11 - i).split('-').map(Number)
  return {
    month: new Date(y, m - 1, 1).toLocaleDateString('vi-VN', { month: 'short' }),
    completeness: DIM_TREND.completeness[i], validity: DIM_TREND.validity[i], consistency: DIM_TREND.consistency[i],
    uniqueness: DIM_TREND.uniqueness[i], accuracy: DIM_TREND.accuracy[i], timeliness: DIM_TREND.timeliness[i],
  }
})

// ════════════════════════════════════════════════════════════════════════════
// Job (SQLWF, Pentaho, Rundeck)
// ════════════════════════════════════════════════════════════════════════════

const EMAIL: Record<string, string> = Object.fromEntries(mockUsers.map(u => [u.name, u.email]))
function job(id: string, name: string, description: string, technology: PipelineJob['technology'], owner: string, team: string,
  inputTableIds: string[], outputTableIds: string[], schedule: string, lastRunAt: string, lastRunStatus: PipelineJob['lastRunStatus'] = 'success'): PipelineJob {
  return { id, name, description, jobType: 'etl', technology, owner, ownerEmail: EMAIL[owner], team, inputTableIds, outputTableIds, status: 'active', schedule, lastRunAt, lastRunStatus }
}

export const mockPipelineJobs: PipelineJob[] = [
  job('pj-001', 'JOB_L1_SYNC_BANKPLUS_CUSTOMER', 'Đồng bộ khách hàng, thuê bao, hồ sơ từ BankPlus (Oracle) lên HDFS', 'Pentaho', OWNER.NAM, TEAM.DE, [], ['ds-005', 'ds-006', 'ds-007'], 'Luồng chung Pentaho (máy .11) - thứ tự 3', at(0, '03:10')),
  job('pj-002', 'JOB_L1_SYNC_BANKPLUS_MONEY_SOURCE', 'Đồng bộ nguồn tiền Mobile Money, token liên kết ngân hàng, NAPAS, e-banking', 'Pentaho', OWNER.NAM, TEAM.DE, [], ['ds-008', 'ds-009', 'ds-010', 'ds-011'], 'Luồng chung Pentaho (máy .11) - thứ tự 4', at(0, '03:42')),
  job('pj-003', 'JOB_L1_SYNC_BCCS_TRANS_GW', 'Kéo log giao dịch cổng BCCS 2 cụm theo PARTITION_DATE', 'Pentaho', OWNER.NAM, TEAM.DE, [], ['ds-012', 'ds-013'], 'Luồng chung Pentaho (máy .12) - thứ tự 1', at(0, '04:05'), 'partial'),
  job('pj-004', 'JOB_L1_SYNC_SPI_TRANS_GW', 'Kéo log giao dịch cổng SPI: OCS, ETC, CDCN', 'Pentaho', OWNER.NAM, TEAM.DE, [], ['ds-015', 'ds-016', 'ds-017'], 'Luồng chung Pentaho (máy .12) - thứ tự 2', at(0, '04:20')),
  job('pj-005', 'JOB_L1_SYNC_KPP_TRANS_GW', 'Kéo giao dịch kênh phân phối đẩy sang BCCS', 'Pentaho', OWNER.NAM, TEAM.DE, [], ['ds-014'], 'Luồng chung Pentaho (máy .12) - thứ tự 3', at(0, '04:31')),
  job('pj-006', 'JOB_L2_VTM_TRANSACTION_GROUP_V02', 'Hợp nhất giao dịch 5 cổng, gắn dịch vụ, nguồn tiền, phí, voucher, cây kênh 4 cấp (SQLExecutor --job JOB_L2_VTM_TRANSACTION_GROUP_V02)', 'SparkSQL', OWNER.HA, TEAM.BDA_TT, ['ds-012', 'ds-013', 'ds-014', 'ds-015', 'ds-016', 'ds-017', 'ds-008'], ['ds-001'], 'Rundeck VTM_L2_DAILY · 0 15 5 * * ?', at(0, '05:15')),
  job('pj-007', 'JOB_L2_VTM_CUSTOMER', 'Dựng ảnh chụp khách hàng từ BankPlus và các nguồn tiền', 'SparkSQL', OWNER.DUC_ANH, TEAM.BDA_KH, ['ds-005', 'ds-006', 'ds-007', 'ds-008', 'ds-009', 'ds-010', 'ds-011'], ['ds-002'], 'Rundeck VTM_L2_DAILY · 0 0 6 * * ?', at(0, '06:00')),
  job('pj-008', 'JOB_L2_VTM_CUSTOMER_HISTORY_UPDATE', 'So sánh ảnh chụp D-1 với D-2, ghi dòng thay đổi', 'SparkSQL', OWNER.DUC_ANH, TEAM.BDA_KH, ['ds-002', 'ds-005'], ['ds-003'], 'Rundeck VTM_L2_DAILY · bước 3', at(0, '06:48')),
  job('pj-009', 'JOB_L2_VTM_LATCHED_CHANNEL', 'Chốt kênh phát triển khách hàng từ AppsFlyer, giới thiệu, kênh online/offline', 'SparkSQL', OWNER.DUC_ANH, TEAM.BDA_KH, ['ds-002', 'ds-001'], ['ds-004'], 'Rundeck · 0 30 7 * * ?', at(0, '07:30')),
  job('pj-010', 'JOB_PYC_31842_BC_GIAO_DICH_VTM_NGAY', 'Báo cáo giao dịch Viettel Money theo ngày (PYC_31842), gửi mail 08:00', 'SparkSQL', OWNER.HA, TEAM.BDA_TT, ['ds-001'], ['ds-018'], 'Rundeck PYC_31842_BC_GD_VTM · 0 20 7 * * ?', at(0, '07:20')),
  job('pj-011', 'JOB_PYC_32107_BC_KH_MOI_VTM_NGAY', 'Báo cáo khách hàng mở mới, định danh theo kênh (PYC_32107)', 'SparkSQL', OWNER.DUC_ANH, TEAM.BDA_KH, ['ds-002', 'ds-004'], ['ds-019'], 'Rundeck PYC_32107_KH_MOI · 0 10 8 * * ?', at(0, '08:10')),
  job('pj-012', 'JOB_PYC_30955_DOI_SOAT_BCCS_GW', 'Đối soát giao dịch cổng BCCS với L2 (PYC_30955)', 'SparkSQL', OWNER.HA, TEAM.BDA_TT, ['ds-012', 'ds-013', 'ds-001'], ['ds-020'], 'Rundeck PYC_30955_DOI_SOAT · 0 40 8 * * ?', at(0, '08:40')),
  job('pj-013', 'JOB_KPI_VTM_GTGD_THANG', 'Tính giá trị giao dịch tháng luỹ kế và 3 nhóm dịch vụ', 'SparkSQL', OWNER.ANH, TEAM.DA, ['ds-018'], ['ds-021', 'ds-022', 'ds-023', 'ds-024'], 'Rundeck KPI_VTM_THANG · 0 15 9 * * ?', at(0, '09:15')),
  job('pj-014', 'JOB_KPI_VTM_KH_HOAT_DONG_THANG', 'Tính số khách hàng hoạt động tháng (MAU)', 'SparkSQL', OWNER.ANH, TEAM.DA, ['ds-018', 'ds-019'], ['ds-025'], 'Rundeck KPI_VTM_THANG · bước 2', at(0, '09:25')),
]

// ════════════════════════════════════════════════════════════════════════════
// Chuỗi ảnh hưởng hạ nguồn (cascade)
// ════════════════════════════════════════════════════════════════════════════

export const cascadeConfig: CascadeConfig = {
  notifyDownstream: true,
  autoWaitingData: true,
  autoRerun: true,
  autoResolve: true,
  cascadeDepth: 0,
  cascadeSummary: true,
}

export const cascadeChains: CascadeChain[] = [
  {
    id: 'chain-001', rootIssueId: 'iss-004', rootTableId: 'ds-013', rootTableName: T['ds-013'],
    affectedEntities: [{ tableId: 'ds-020', tableName: T['ds-020'], type: 'report', status: 'active' }],
    status: 'resolved', startedAt: at(0, '06:00'), resolvedAt: at(0, '09:12'), totalEvents: 6,
  },
  {
    id: 'chain-002', rootIssueId: 'iss-009', rootTableId: TX, rootTableName: T[TX],
    affectedEntities: [
      { tableId: 'ds-018', tableName: T['ds-018'], type: 'report', status: 'active' },
      { tableId: 'ds-021', tableName: T['ds-021'], type: 'kpi', status: 'active' },
    ],
    status: 'resolved', startedAt: at(12, '06:50'), resolvedAt: at(12, '12:25'), totalEvents: 7,
  },
]

const ev = (id: string, chainId: string, trigger: string, src: string, aff: string, affectedType: CascadeEvent['affectedType'],
  eventType: CascadeEvent['eventType'], message: string, timestamp: string, extra: Partial<CascadeEvent> = {}): CascadeEvent =>
  ({ id, chainId, triggerIssueId: trigger, sourceTableId: src, sourceTableName: T[src], affectedTableId: aff, affectedTableName: T[aff], affectedType, eventType, message, timestamp, ...extra })

export const cascadeEvents: CascadeEvent[] = [
  ev('ce-001', 'chain-001', 'iss-004', 'ds-013', 'ds-013', 'source', 'cascade_triggered', `Quá 05:30 chưa có phân vùng ${pd(1)} của L1_BCCS_TRANS_GW1. Bảng chuyển "Chờ dữ liệu".`, at(0, '06:00'), { previousStatus: 'active', newStatus: 'waiting_data' }),
  ev('ce-002', 'chain-001', 'iss-004', 'ds-013', 'ds-020', 'report', 'status_changed', 'RPT_DOI_SOAT_BCCS_GW_NGAY chuyển "Chờ dữ liệu" do bảng nguồn chưa sẵn sàng.', at(0, '06:00'), { previousStatus: 'active', newStatus: 'waiting_data' }),
  ev('ce-003', 'chain-001', 'iss-004', 'ds-013', 'ds-020', 'report', 'notification_sent', `Gửi Telegram nhóm "DQ - Cảnh báo VTM" và email ${OWNER.HA}: báo cáo đối soát có thể trễ.`, at(0, '06:01'), { notificationRecipient: OWNER.HA, notificationChannel: 'email' }),
  ev('ce-004', 'chain-001', 'iss-004', 'ds-013', 'ds-013', 'source', 'resolved', 'Phân vùng ghi xong 06:34. Chạy lại DQ: 3/3 rule đạt điều kiện dữ liệu.', at(0, '06:38'), { previousStatus: 'waiting_data', newStatus: 'active' }),
  ev('ce-005', 'chain-001', 'iss-004', 'ds-013', 'ds-020', 'report', 'revalidation_started', 'Tự chạy lại JOB_PYC_30955_DOI_SOAT_BCCS_GW và DQ báo cáo đối soát.', at(0, '08:40'), { previousStatus: 'waiting_data', newStatus: 'revalidating' }),
  ev('ce-006', 'chain-001', 'iss-004', 'ds-013', 'ds-020', 'report', 'chain_completed', 'Báo cáo đối soát có dữ liệu 09:05, trở về Hoạt động. Còn cảnh báo chênh lệch 0,07% (iss-005).', at(0, '09:12'), { previousStatus: 'revalidating', newStatus: 'active' }),
  ev('ce-101', 'chain-002', 'iss-009', TX, TX, 'source', 'cascade_triggered', 'Số dòng giảm 18% so với trung bình 7 ngày. Bảng chuyển trạng thái lỗi.', at(12, '06:50'), { previousStatus: 'active', newStatus: 'error' }),
  ev('ce-102', 'chain-002', 'iss-009', TX, 'ds-018', 'report', 'status_changed', 'RPT_VTM_GIAO_DICH_NGAY tạm dừng gửi mail, chuyển "Chờ dữ liệu".', at(12, '06:51'), { previousStatus: 'active', newStatus: 'waiting_data' }),
  ev('ce-103', 'chain-002', 'iss-009', TX, 'ds-021', 'kpi', 'status_changed', 'KPI_VTM_GTGD_THANG chuyển "Chờ dữ liệu".', at(12, '06:51'), { previousStatus: 'active', newStatus: 'waiting_data' }),
  ev('ce-104', 'chain-002', 'iss-009', TX, 'ds-018', 'report', 'notification_sent', `Báo ${OWNER.HA} và đơn vị nhận báo cáo: báo cáo ngày gửi muộn.`, at(12, '06:52'), { notificationRecipient: OWNER.HA, notificationChannel: 'email' }),
  ev('ce-105', 'chain-002', 'iss-009', TX, TX, 'source', 'resolved', 'Đã nạp bù SPI và chạy lại job L2. Số dòng 10.297.553, DQ đạt.', at(12, '11:40'), { previousStatus: 'error', newStatus: 'active' }),
  ev('ce-106', 'chain-002', 'iss-009', TX, 'ds-018', 'report', 'revalidation_started', 'Chạy lại báo cáo ngày và KPI tháng.', at(12, '11:45'), { previousStatus: 'waiting_data', newStatus: 'revalidating' }),
  ev('ce-107', 'chain-002', 'iss-009', TX, 'ds-021', 'kpi', 'chain_completed', 'Báo cáo và KPI cập nhật xong, gửi lại mail 12:20. Chuỗi khôi phục sau 5 giờ 35 phút.', at(12, '12:25'), { previousStatus: 'revalidating', newStatus: 'active' }),
]

// ════════════════════════════════════════════════════════════════════════════
// Kết quả đối soát báo cáo
// ════════════════════════════════════════════════════════════════════════════

function recon(id: string, r: QualityRule, reportColumn: string, sourceColumn: string, sourceValue: number, reportValue: number): ReconciliationResult {
  const cfg = r.metricConfig!
  const variance = Math.round(Math.abs(reportValue - sourceValue) / sourceValue * 10000) / 100
  return {
    id, ruleId: r.id, ruleName: r.name, metricType: cfg.metricType,
    reportTableId: r.tableId, reportTableName: r.tableName, reportColumn,
    sourceTableId: cfg.sourceTableId!, sourceTableName: T[cfg.sourceTableId!], sourceColumn,
    reportValue, sourceValue, variance, tolerancePct: cfg.tolerancePct ?? 0,
    result: r.lastResult === 'fail' ? 'fail' : r.lastResult === 'warning' ? 'warning' : 'pass',
    qualityScore: r.lastScore!, checkedAt: r.lastRunAt!,
  }
}

export const reconciliationResults: ReconciliationResult[] = [
  recon('recon-001', ruleId('ds-018', 'Đối soát tổng GTGD'), 'SUM(TONG_GTGD)', "SUM(trans_amount) WHERE trans_status = '1'", 8461273904500, 8461281145200),
  recon('recon-002', ruleId('ds-018', 'Số dòng khớp'), 'COUNT(*)', 'COUNT(DISTINCT service_code, MONEY_SOURCE, level_id_1)', 18426, 18426),
  recon('recon-003', ruleId('ds-019', 'Đối soát số KH'), 'SUM(SL_KH_MO_MOI)', 'COUNT(cust_id) mở trong ngày', 41287, 41264),
  recon('recon-004', ruleId('ds-020', 'Chênh lệch tiền'), 'SUM(TONG_TIEN_GW)', 'SUM(trans_amount) L2, PARTITION_SOURCE = BCCS', 2714035200000, 2715934800000),
]

// ════════════════════════════════════════════════════════════════════════════
// Điểm KPI theo kỳ
// ════════════════════════════════════════════════════════════════════════════

function kpiRows(kpiId: string, history: number[], ruleScores: number[][]): KpiPeriodResult[] {
  const rs = mockRules.filter(r => r.tableId === kpiId)
  return history.map((q, i) => ({
    kpiId, period: month(history.length - i), qualityScore: q, previousScore: i > 0 ? history[i - 1] : q - 1,
    ruleResults: rs.map((r, j) => {
      const score = ruleScores[i][j] ?? r.lastScore!
      return { ruleId: r.id, ruleName: r.name, score, result: score >= r.threshold.warning ? 'pass' : score >= r.threshold.critical ? 'warning' : 'fail' }
    }),
  }))
}

export const kpiPeriodResults: KpiPeriodResult[] = [
  ...kpiRows('ds-021', [95, 96, 96], [[95.8, 99.1, 100], [96.9, 99.5, 100], [96.5, 99.4, 100]]),
  ...kpiRows('ds-022', [94, 95, 96], [[93.6], [94.8], [95.2]]),
  ...kpiRows('ds-023', [96, 96, 96], [[96.4], [97.0], [97.1]]),
  ...kpiRows('ds-024', [95, 92, 95], [[95.5], [91.0], [93.8]]),
  ...kpiRows('ds-025', [96, 97, 97], [[97.6, 100], [98.0, 100], [98.2, 100]]),
]

export function getDownstreamJobs(tableId: string): PipelineJob[] {
  return mockPipelineJobs.filter(job => job.inputTableIds.includes(tableId))
}

export function getUpstreamJobs(tableId: string): PipelineJob[] {
  return mockPipelineJobs.filter(job => job.outputTableIds.includes(tableId))
}
