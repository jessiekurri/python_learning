// Minutes on a continuous day axis. 28:00 means 04:00 the next morning.
const shifts = {
  easy:   {label:'简单',start:420,open:600,close:960,end:1380,firstDay:[3,5],count:[10,20],cash:200,extraDish:.10,patience:[[9,12],[12,18],[18,24]]},
  normal: {label:'普通',start:420,open:600,close:960,end:1380,firstDay:[5,10],count:[20,30],cash:200,extraDish:.20,patience:[[4.5,6],[6,9],[9,15]]},
  night:  {label:'微恐',start:900,open:1200,close:1680,end:1860,count:[40,50],cash:30,extraDish:.35,patience:[[4.5,6],[6,9],[9,15]]}
};
const fuelRules = {
  capacity:100, legacyCapacity:30, perStop:1, price:1.50, low:.20, critical:.10,
  rescueCost:50, rescueMinutes:60, rescueLevel:.50
};
const timing = {
  days:99, dawn:420, dusk:1140, restStep:10, patientSeconds:10, warning:.3,
  capacity:3, gap:[5,15], groups:[.2,.8], buffer:1.2,
  costs:{stop:10,checkout:10,fashion:5,fuel:10,light:30,medium:60,heavy:120,
    bank:10,books:10,social:5,story:10,charity:30,reply:5,miss:5},
  dishes:{drink:3,latte:5,ice:5,sweet:5,dessert:8,cake:10,special:15},
  arcade:{snake:{seconds:30,minutes:5},mole:{seconds:30,minutes:5},bird:{seconds:30,minutes:5}},
  idleSeconds:5
};
