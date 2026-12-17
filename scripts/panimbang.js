// Panimbang | Adapted from Appendix 1, pages 51–70
// Import the 2024 district boundary as a FeatureCollection named panimbangBoundary.
// For a drawn polygon, replace the next assignment with var AOI = geometry;
// End dates are exclusive. See the README for reproduction limits.
// ST_B10 already measures surface temperature. BT follows the appendix naming.
// NDVI uses the original digital numbers to match the appendix.
var AOI = panimbangBoundary.geometry();
var useTwoScenes = false; // true selects the two scenes described in Chapter III.
//================================================
// LAND SURFACE TEMPERATURE (LST)
// NDVI BASED EMISSIVITY METHOD
// LANDSAT 8 COLLECTION 2 LEVEL 2
// NDVI: 5 CLASSES | LST: 5 CLASSES
//================================================

// 1. CLOUD MASK
function maskL8(image){
  var qa = image.select('QA_PIXEL');
  var mask = qa.bitwiseAnd(1 << 3).eq(0)
      .and(qa.bitwiseAnd(1 << 4).eq(0))
      .and(qa.bitwiseAnd(1 << 2).eq(0));
  return image.updateMask(mask);
}

// 2. LANDSAT COMPOSITE
function getComposite(start,end){
  var collection = ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
      .filterBounds(AOI)
      .filterDate(start,end)
      .sort('CLOUD_COVER')
      .map(maskL8);
  if (useTwoScenes) collection = collection.limit(2, 'CLOUD_COVER');
  print('Scene count from ' + start, collection.size());
  return collection.median().clip(AOI);
}
var L22 = getComposite('2022-01-01','2022-12-31');
var L26 = getComposite('2026-01-01','2026-06-30');
print(L22);
print(L26);
Map.centerObject(AOI,12);

// 3. NDVI
function getNDVI(image){
  return image.normalizedDifference(['SR_B5','SR_B4'])
      .rename('NDVI');
}
var NDVI22 = getNDVI(L22);
var NDVI26 = getNDVI(L26);
print('NDVI 2022',NDVI22);
print('NDVI 2026',NDVI26);

// 3.1 NDVI VISUALIZATION
var ndviVis = {
  min:-1,
  max:1,
  palette:[
    '#a50026',
    '#d73027',
    '#fee08b',
    '#ffffbf',
    '#a6d96a',
    '#1a9850',
    '#006837'
  ]
};
print('NDVI Visualization Loaded');

// 3.2 NDVI CLASSIFICATION (5 CLASSES)
// Class 1 : -1    - 0.15
// Class 2 : 0.15 - 0.25
// Class 3 : 0.25 - 0.35
// Class 4 : 0.35 - 0.45
// Class 5 : 0.45 - 1
function classifyNDVI(image){
  return image.expression(
    "(b('NDVI') < 0.15) ? 1" +
    ": (b('NDVI') < 0.25) ? 2" +
    ": (b('NDVI') < 0.35) ? 3" +
    ": (b('NDVI') < 0.45) ? 4" +
    ": 5"
  ).rename('NDVI_Class');
}
var NC22 = classifyNDVI(NDVI22);
var NC26 = classifyNDVI(NDVI26);
print('NDVI Class 2022',NC22);
print('NDVI Class 2026',NC26);
var ndviClassVis = {
  min:1,
  max:5,
  palette:[
    '#a50026',
    '#f46d43',
    '#fee08b',
    '#66bd63',
    '#006837'
  ]
};
Map.addLayer(NC22.clip(AOI),ndviClassVis,'NDVI Class 2022');
Map.addLayer(NC26.clip(AOI),ndviClassVis,'NDVI Class 2026',false);
print('NDVI Classification Loaded');

// 4. BRIGHTNESS TEMPERATURE
function getBT(image){
  return image.select('ST_B10')
      .multiply(0.00341802)
      .add(149.0)
      .rename('BT');
}
var BT22 = getBT(L22);
var BT26 = getBT(L26);
print(BT22);
print(BT26);

// 5. NDVI MIN MAX
function getMinMax(ndvi){
  var stat = ndvi.reduceRegion({
      reducer:ee.Reducer.minMax(),
      geometry:AOI,
      scale:30,
      maxPixels:1e13
  });
  return stat;
}
var mm22 = getMinMax(NDVI22);
var mm26 = getMinMax(NDVI26);
print(mm22);
print(mm26);

// 6. FRACTIONAL VEGETATION
function getPv(ndvi,stat){
  var min = ee.Number(stat.get('NDVI_min'));
  var max = ee.Number(stat.get('NDVI_max'));
  return ndvi.subtract(min)
      .divide(max.subtract(min))
      .pow(2)
      .rename('Pv');
}
var Pv22 = getPv(NDVI22,mm22);
var Pv26 = getPv(NDVI26,mm26);
print(Pv22);
print(Pv26);

// 7. LAND SURFACE EMISSIVITY
function getLSE(pv){
  return pv.multiply(0.004)
      .add(0.986)
      .rename('LSE');
}
var LSE22 = getLSE(Pv22);
var LSE26 = getLSE(Pv26);
print(LSE22);
print(LSE26);

// 8. LAND SURFACE TEMPERATURE
function getLST(bt,lse){
  var lambda = 10.895e-6;
  var p = 1.438e-2;
  var lst = bt.expression(
    '(BT/(1 + (lambda*BT/p)*log(E)))-273.15',
    {
      BT:bt,
      lambda:lambda,
      p:p,
      E:lse
    }
  );
  return lst.rename('LST');
}
var LST22 = getLST(BT22,LSE22);
var LST26 = getLST(BT26,LSE26);
print('LST 2022',LST22);
print('LST 2026',LST26);

// 9. LST VISUALIZATION
var lstVis = {
  min:20,
  max:40,
  palette:[
    '#313695',
    '#4575b4',
    '#74add1',
    '#abd9e9',
    '#e0f3f8',
    '#ffffbf',
    '#fee090',
    '#fdae61',
    '#f46d43',
    '#d73027',
    '#a50026'
  ]
};
print('LST Visualization Loaded');

// 10. LST CLASSIFICATION (5 CLASSES)
// Class 1 : < 20 C
// Class 2 : 20 - 25 C
// Class 3 : 25 - 30 C
// Class 4 : 30 - 35 C
// Class 5 : >= 35 C
function classifyLST(image){
  return image.expression(
    "(b('LST') < 20) ? 1" +
    ": (b('LST') < 25) ? 2" +
    ": (b('LST') < 30) ? 3" +
    ": (b('LST') < 35) ? 4" +
    ": 5"
  ).rename('Class');
}
var LC22 = classifyLST(LST22);
var LC26 = classifyLST(LST26);
print('LST Class 2022',LC22);
print('LST Class 2026',LC26);
var classVis = {
min:1,
max:5,
palette:[
  '#313695',
  '#74add1',
  '#fee090',
  '#f46d43',
  '#a50026'
]
};
Map.addLayer(LC22.clip(AOI),classVis,'LST Class 2022');
Map.addLayer(LC26.clip(AOI),classVis,'LST Class 2026',false);
print('LST Classification Loaded');

// 11. LST STATISTIC
function getStatistic(image,year){
  var stat = image.reduceRegion({
    reducer:ee.Reducer.min()
      .combine({
        reducer2:ee.Reducer.max(),
        sharedInputs:true
      })
      .combine({
        reducer2:ee.Reducer.mean(),
        sharedInputs:true
      })
      .combine({
        reducer2:ee.Reducer.stdDev(),
        sharedInputs:true
      }),
    geometry:AOI,
    scale:30,
    maxPixels:1e13
  });
  return ee.Feature(null,{
    Year:year,
    Min:stat.get('LST_min'),
    Max:stat.get('LST_max'),
    Mean:stat.get('LST_mean'),
    Std:stat.get('LST_stdDev')
  });
}
var statTable = ee.FeatureCollection([
getStatistic(LST22,'2022'),
getStatistic(LST26,'2026')
]);
print('LST Statistic',statTable);

// 12. TIME SERIES CHART
var chart = ui.Chart.feature.byFeature(
statTable,
'Year',
'Mean'
)
.setChartType('LineChart')
.setOptions({
title:'Mean Land Surface Temperature',
lineWidth:3,
pointSize:6,
curveType:'function',
hAxis:{
title:'Year'
},
vAxis:{
title:'Temperature (°C)'
}
});
print(chart);

// 13. LST CHANGE
var change = LST26.subtract(LST22).rename('Change');
Map.addLayer(
change,
{
min:-5,
max:5,
palette:[
'0000ff',
'ffffff',
'ff0000'
]
},
'LST Change 2022-2026'
);
print('LST Change',change);

// 14. EXPORT RASTER LST
Export.image.toDrive({
  image: LST22,
  description: 'LST_2022',
  folder: 'LST',
  fileNamePrefix: 'LST_2022',
  region: AOI,
  scale: 30,
  maxPixels: 1e13
});
Export.image.toDrive({
  image: LST26,
  description: 'LST_2026',
  folder: 'LST',
  fileNamePrefix: 'LST_2026',
  region: AOI,
  scale: 30,
  maxPixels: 1e13
});

// 15. EXPORT RASTER NDVI CLASS
Export.image.toDrive({
  image: NC22.toInt(),
  description: 'NDVI_Class_2022',
  folder: 'LST',
  fileNamePrefix: 'NDVI_Class_2022',
  region: AOI,
  scale: 30,
  maxPixels: 1e13
});
Export.image.toDrive({
  image: NC26.toInt(),
  description: 'NDVI_Class_2026',
  folder: 'LST',
  fileNamePrefix: 'NDVI_Class_2026',
  region: AOI,
  scale: 30,
  maxPixels: 1e13
});

// 16. EXPORT LST STATISTICS
Export.table.toDrive({
  collection: statTable,
  description: 'LST_Statistics_2022_2026',
  folder: 'LST',
  fileFormat: 'CSV'
});

// 17. LST AREA (HA) - 5 CLASSES
function areaLST(image, classValue){
  var area = ee.Image.pixelArea().divide(10000)
    .updateMask(image.eq(classValue))
    .reduceRegion({
      reducer: ee.Reducer.sum(),
      geometry: AOI,
      scale: 30,
      maxPixels: 1e13
    });
  return ee.Number(area.get('area'));
}

// 18. NDVI AREA (HA) - 5 CLASSES
function areaNDVI(image, classValue){
  var area = ee.Image.pixelArea().divide(10000)
    .updateMask(image.eq(classValue))
    .reduceRegion({
      reducer: ee.Reducer.sum(),
      geometry: AOI,
      scale: 30,
      maxPixels: 1e13
    });
  return ee.Number(area.get('area'));
}

// 19. TABLE LST AREA (HA) - 5 CLASSES
function makeRowLST(classImage, year){
  return ee.Feature(null,{
    year:year,
    c1:areaLST(classImage,1),
    c2:areaLST(classImage,2),
    c3:areaLST(classImage,3),
    c4:areaLST(classImage,4),
    c5:areaLST(classImage,5)
  });
}
var lstAreaTable = ee.FeatureCollection([
  makeRowLST(LC22,'2022'),
  makeRowLST(LC26,'2026')
]);
print('LST Area Table (5 classes)',lstAreaTable);

// 20. TABLE NDVI AREA (HA) - 5 CLASSES
function makeRowNDVI(classImage, year){
  return ee.Feature(null,{
    year:year,
    n1:areaNDVI(classImage,1),
    n2:areaNDVI(classImage,2),
    n3:areaNDVI(classImage,3),
    n4:areaNDVI(classImage,4),
    n5:areaNDVI(classImage,5)
  });
}
var ndviAreaTable = ee.FeatureCollection([
  makeRowNDVI(NC22,'2022'),
  makeRowNDVI(NC26,'2026')
]);
print('NDVI Area Table (5 classes)',ndviAreaTable);
Export.table.toDrive({
  collection: ndviAreaTable,
  description: 'NDVI_Area_Table_2022_2026',
  folder: 'LST',
  fileFormat: 'CSV'
});
Export.table.toDrive({
  collection: lstAreaTable,
  description: 'LST_Area_Table_2022_2026',
  folder: 'LST',
  fileFormat: 'CSV'
});

// 21. CHART LST AREA (HA) - 5 CLASSES
var chartArea = ui.Chart.feature.byFeature({
  features: lstAreaTable,
  xProperty: 'year',
  yProperties: ['c1','c2','c3','c4','c5']
})
.setChartType('ColumnChart')
.setOptions({
  title: 'LST Class Area (ha) - 5 classes',
  isStacked: true,
  hAxis: {title:'Year'},
  vAxis: {title:'Area (ha)'},
  colors:[
    '#313695',
    '#74add1',
    '#fee090',
    '#f46d43',
    '#a50026'
  ]
});
print(chartArea);

// 22. CHART NDVI AREA (HA) - 5 CLASSES
var chartAreaNDVI = ui.Chart.feature.byFeature({
  features: ndviAreaTable,
  xProperty: 'year',
  yProperties: ['n1','n2','n3','n4','n5']
})
.setChartType('ColumnChart')
.setOptions({
  title: 'NDVI Class Area (ha) - 5 classes',
  isStacked: true,
  hAxis: {title:'Year'},
  vAxis: {title:'Area (ha)'},
  colors:[
    '#a50026',
    '#f46d43',
    '#fee08b',
    '#66bd63',
    '#006837'
  ]
});
print(chartAreaNDVI);

// 23. NDVI - LST CORRELATION
function corr(ndvi, lst, year){
  var sample = ndvi.addBands(lst).sample({
    region: AOI,
    scale: 30,
    numPixels: 5000,
    seed: 1
  });
  var corr = sample.reduceColumns({
    reducer: ee.Reducer.pearsonsCorrelation(),
    selectors: ['NDVI','LST']
  });
  var n = sample.size();
  return ee.Feature(null,{
    year: year,
    correlation: corr.get('correlation'),
    n: n
  });
}
var corrTable = ee.FeatureCollection([
  corr(NDVI22,LST22,'2022'),
  corr(NDVI26,LST26,'2026')
]);
print('NDVI-LST Correlation',corrTable);

// 24. CHART NDVI - LST CORRELATION
var corrChart = ui.Chart.feature.byFeature(
  corrTable,
  'year',
  'correlation'
)
.setChartType('LineChart')
.setOptions({
  title:'Correlation NDVI vs LST',
  lineWidth:3,
  pointSize:6,
  hAxis:{title:'Year'},
  vAxis:{title:'Correlation'}
});
print(corrChart);

// 25. Two-sided correlation test. H0 assumes zero correlation.
// t = r * sqrt(n - 2) / sqrt(1 - r²), with n - 2 degrees of freedom.
function testCorrelation(feature){
  var r = ee.Number(feature.get('correlation'));
  var n = ee.Number(feature.get('n'));
  var df = n.subtract(2);
  var tStatistic = r.multiply(df.sqrt())
      .divide(ee.Number(1).subtract(r.pow(2)).sqrt());
  return feature.set({
    df: df,
    t_statistic: tStatistic,
    t_statistic_abs: tStatistic.abs()
  });
}
var testedCorrelations = corrTable.map(testCorrelation);
print('Correlation significance test (t-test)',testedCorrelations);

// 26. Interpret strength and significance.
// For large samples, use 1.96 as the approximate two-sided 5% critical value.
// Use a t critical value for the appropriate degrees of freedom for small samples.
var T_CRITICAL = 1.96;
function interpretCorrelation(feature){
  var r = ee.Number(feature.get('correlation'));
  var rAbs = r.abs();
  var tStatisticAbs = ee.Number(feature.get('t_statistic_abs'));
  var strength = ee.Algorithms.If(
    rAbs.lt(0.20),'Very weak',
    ee.Algorithms.If(
      rAbs.lt(0.40),'Weak',
      ee.Algorithms.If(
        rAbs.lt(0.60),'Moderate',
        ee.Algorithms.If(
          rAbs.lt(0.80),'Strong',
          'Very strong'
        )
      )
    )
  );
  var direction = ee.Algorithms.If(
    r.gte(0),'Positive','Negative'
  );
  var significance = ee.Algorithms.If(
    tStatisticAbs.gt(T_CRITICAL),
    'Significant (reject H0)',
    'Not significant (fail to reject H0)'
  );
  return feature.set({
    direction: direction,
    correlation_strength: strength,
    t_critical: T_CRITICAL,
    significance: significance
  });
}
var corrTableFinal = testedCorrelations.map(interpretCorrelation);
print('NDVI and LST correlation results',corrTableFinal);

// 27. EXPORT CORRELATION TEST RESULTS
Export.table.toDrive({
  collection: corrTableFinal,
  description: 'NDVI_LST_Correlation_Test_2022_2026',
  folder: 'LST',
  fileFormat: 'CSV',
  selectors: [
    'year',
    'n',
    'correlation',
    'df',
    't_statistic',
    't_critical',
    'direction',
    'correlation_strength',
    'significance'
  ]
});

// 28. SCATTER PLOT NDVI VS LST
function getSampleNDVI_LST(ndvi, lst){
  return ndvi.addBands(lst).sample({
    region: AOI,
    scale: 30,
    numPixels: 2000,
    seed: 1
  });
}
var sample22 = getSampleNDVI_LST(NDVI22,LST22);
var sample26 = getSampleNDVI_LST(NDVI26,LST26);
var scatter22 = ui.Chart.feature.byFeature({
  features: sample22,
  xProperty: 'NDVI',
  yProperties: ['LST']
})
.setChartType('ScatterChart')
.setOptions({
  title: 'Scatter Plot NDVI vs LST - 2022',
  hAxis: {title: 'NDVI'},
  vAxis: {title: 'LST (°C)'},
  pointSize: 2,
  trendlines: {0: {type:'linear', color:'red', showR2:true, visibleInLegend:true}}
});
var scatter26 = ui.Chart.feature.byFeature({
  features: sample26,
  xProperty: 'NDVI',
  yProperties: ['LST']
})
.setChartType('ScatterChart')
.setOptions({
  title: 'Scatter Plot NDVI vs LST - 2026',
  hAxis: {title: 'NDVI'},
  vAxis: {title: 'LST (°C)'},
  pointSize: 2,
  trendlines: {0: {type:'linear', color:'red', showR2:true, visibleInLegend:true}}
});
print(scatter22);
print(scatter26);
