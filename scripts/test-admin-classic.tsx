import React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {load} from 'cheerio';
import {Clock, IndianRupee} from 'lucide-react';
import {AdminClassicMenu, filterMenu, staffLabel} from '../src/components/AdminClassicMenu';

const groups=[
  {key:'apps',label:'Customers',collapsible:true,items:[{id:'pending',label:'Pending Review',icon:Clock,count:0}]},
  {key:'finance',label:'Finance',collapsible:true,items:[{id:'payu',label:'PayU Transactions',icon:IndianRupee,count:8}]}
];
assert.equal(staffLabel('Operator (Staff Admin) (Staff Admin)'), 'Operator');
assert.equal(staffLabel('Asha (Accounts)'), 'Asha (Accounts)');
assert.equal(filterMenu(groups,'PAYU finance')[0].items[0].id,'payu');
assert.equal(filterMenu(groups,'no match').length,0);
for(const compact of [true,false]){
  const $=load(renderToStaticMarkup(<AdminClassicMenu groups={groups} active="pending" compact={compact} select={()=>{}}/>));
  assert.equal($('.ac-link').length,2);
  assert.equal($('[aria-current="page"]').length,1);
  assert.equal($('.ac-find').length,compact?0:1);
  if(!compact)assert.equal($('.ac-link b').first().text(),'0');
  else assert.equal($('.ac-link').first().attr('aria-label'),'Pending Review');
}
console.log('Admin menu, filter, role, counter and compact mode checks passed');
