import type {SarkariItem} from '../data/sarkariMeta';
import {computeSarkariStatus} from './sarkariStatus';
import {classifySarkariNotice} from './noticeClassification';

export function assistedArticle(item:SarkariItem){
  const status=computeSarkariStatus(item);
  if(status.verificationStatus==='needs_verification' || status.isCancelled || status.isClosed || status.isUpcoming || item.isCancelled)return;
  if(item.formArticle)return 'Form assistance: '+item.title;
  const {canonicalType,isAmbiguous}=classifySarkariNotice(item);
  if(isAmbiguous || !['admission','recruitment','exam_form','scheme'].includes(canonicalType))return;
  if(/\b(?:final vacancies|final vacancy|answer key|exam instructions|typing test|date sheet)\b/i.test(item.title))return;
  if(status.isOpen || canonicalType==='scheme')return 'Filing Application: '+item.title;
}

export function guideApplication(guide:{stepByStep:string[];title:string}){
  return !/\b(answer key|admit card|results?|closed|cancelled)\b/i.test(guide.title) &&
    /\b(apply|application|enrol|register|submit)\b/i.test(guide.stepByStep.join(' '));
}
