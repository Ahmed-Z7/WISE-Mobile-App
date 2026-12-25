import { Icon } from '../../../src/ui/icons';
import { STATUS } from '../../../src/data/hazards';
import { statusName } from '../terms';

export const Status = ({ is }) => <span class={`status ${is}`}><Icon name={STATUS[is].icon} size={16} stroke={2.2} />{statusName(is)}</span>;
