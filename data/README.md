# Team 6 | Roof reference pack

This is a screening dataset, not an as-built survey. Do not use it to certify a roof or estimate field accuracy.

## Data and attribution
© OpenStreetMap contributors. The OSM-derived database is available under ODbL 1.0, https://www.openstreetmap.org/copyright and https://opendatacommons.org/licenses/odbl/1-0/. Retain attribution when displaying the polygons. Source API https://api.openstreetmap.org/api/0.6/map.json with bounding boxes west,south,east,north below. Each CSV row includes a direct source URL and the OSM way edit timestamp, not a survey date.

- VKU 108.248,15.971,108.258,15.979 · campus ways 338489785 and 1169542373
- JNU Ara 126.552,33.448,126.570,33.461 · campus way 369649909
- KMUTNB Bangkok 100.509,13.818,100.519,13.825 · campus way 870421058

## Files
- buildings.geojson holds the 107 named closed building ways shown in the app; buildings.csv lists 114, including 7 without a name. Both contain ways with all vertices inside the selected campus boundaries. WGS84 longitude, latitude. Excludes small features below 50 m², construction, ruins and members of building relations. The app shows the 107 named buildings (building-names.json) and hides the other 7. Coverage is incomplete. Verify ownership, names, construction changes and interior courtyards.
- buildings.csv contains area_m2 from local WGS84 east/north projections checked against geodesic polygon areas. box_long_m and box_short_m describe an enclosing rotated rectangle, not measured wall lengths. fill_ratio is the fraction of this box occupied. lat and lon average vertices. center_offset_m measures from that average to the Synergy crosshair. target_inside selects the way containing the default crosshair.
- comparison.csv uses the first suggested gross outline at zoom 18, 1440 × 960 viewport, Synergy 2e4e427. Signed difference = 100 × (Synergy / OSM − 1). IoU is intersection divided by union before any alignment. Centroid distance uses polygon area centroids. These three targets were used in tuning and are unsuitable as an independent test. The JNU and Bangkok outputs used color segmentation, VKU used the building model.
- VKU-north-wing.geojson is a manual subdivision of way 1044449889. We closed the top wing across its connector between the two inner corners using vertices 23 through 32 (zero-based in the supplied GeoJSON). Area 1,971.3 m². This analyst-defined split is not a separate surveyed building.

## Evidence and next checks
1. VKU annual report, table on pages 15–16. Land and floor area only. Request the roof plan and connector dimensions for the north dormitory wing at 15.973646, 108.251854.
https://vku.udn.vn/wp-content/uploads/2025/04/622-bc-thuong-nien-cua-VKU-nam-2024_0001.pdf#page=15
2. JNU dormitory project agreement, Annex 1, 3,135.17 m² project building area. Different facility from the Social Sciences target. Request a 지붕평면도 for 사회과학대학 at 33.454883, 126.561597.
https://dormitory.jejunu.ac.kr/dormitory/intro/Private.htm?act=download&no=2&page=1&seq=44447#page=3
3. KMUTNB archival catalogue, survey started in 1994. Confirm the current building and obtain a dimensioned แบบแปลนหลังคา for อาคาร 40 ปี at 13.821206, 100.514810. Check imagery alignment against nearby buildings before adjusting the detector.
https://archives.lib.kmutnb.ac.th/s/archives/item/545
https://www.kmutnb.ac.th/life-in-the-university/bangkok.aspx
4. Separate example only. KMUTNB Faculty of Business Administration Rayong roof drawing, page 21. Do not apply to Bangkok.
https://fba.kmutnb.ac.th/main/wp-content/uploads/2026/02/TOR922569.pdf#page=21

For a holdout, preselect unseen buildings across shape and size classes at each site. Compare gross horizontal roof polygons at the same epoch, including a consistent rule for eaves, holes and connectors. Record no-detections. Report sample size, detection rate, median absolute area difference in percent and median IoU by campus. Never use the solar reserve or usable panel area in this comparison.
