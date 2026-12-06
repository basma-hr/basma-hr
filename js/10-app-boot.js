// ==================== 10. نقطة التشغيل والتهيئة النهائية لمنصة بصمة HR ====================
// تشغيل أولي نظيف وفوري بدون أي ومضة: نبني الشاشة المقسمة قبل إظهار الصفحة!
    injectBackgroundWatermark();
    buildLoginAndHeaderOnce();
    if (!IS_VIP_HR_DEMO) upgradeLoginScreenV62();
    injectExtendedFormFields();
    injectBasmaFooterCopyrights();
    renderAllViews();
    document.body.classList.add("basma-ready");
