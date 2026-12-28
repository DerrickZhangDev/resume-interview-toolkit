/**
 * 简历体检模块出口
 *
 * 用法：
 *   const result = auditResume(resumeText, jdText, 'fresh');
 *
 * 纯函数、无副作用、不联网：简历文本不出本机，这也是它相对在线 AI 工具的最大差别。
 */
export { auditResume, pickTemplate } from './engine';
export { normalizeResume, countChars } from './text';
export { segmentResume } from './segment';

export type {
  AuditDimension,
  AuditIssue,
  AuditResult,
  Audience,
  DimensionScore,
  IssueSeverity,
  ResumeSegment,
  ResumeStats,
  SegmentKey,
  TemplateHint,
} from './types';
