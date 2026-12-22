const LABELS = { upcoming: '예정', ongoing: '진행 중', ended: '끝난 축제' }

export default function PeriodStatus({ status }) {
  return <span className={`period-status is-${status}`}>{LABELS[status]}</span>
}
