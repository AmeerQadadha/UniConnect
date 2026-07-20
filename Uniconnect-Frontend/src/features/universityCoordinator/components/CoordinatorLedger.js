import { LedgerChart, LedgerPage } from "../../../shared/components/LedgerUI";

export {
  ActionLink,
  EmptyLedger,
  ErrorLedger,
  formatCount,
  LedgerMetric,
  LoadingLedger,
  MetricStrip,
  SectionHeader,
  StatusText,
} from "../../../shared/components/LedgerUI";

export {
  WorkspaceFilterSelect,
  WorkspaceListHeader,
  WorkspacePanel,
  WorkspacePanelHeader,
  WorkspaceRecordCard,
  WorkspaceRecordKicker,
  WorkspaceRecordMeta,
  WorkspaceRecordSubtitle,
  WorkspaceRecordTitle,
} from "./CoordinatorWorkspace";

export function CoordinatorPage(props) {
  return <LedgerPage {...props} />;
}

export function CoordinatorChart(props) {
  return <LedgerChart {...props} />;
}
