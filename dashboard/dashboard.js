const programForm = document.getElementById('programForm');
		const programTableBody = document.querySelector('#programTable tbody');
		const programFormPanel = document.getElementById('programFormPanel');
		const programCount = document.getElementById('programCount');
		const searchInput = document.getElementById('programSearch');
		const serviceFormPanel = document.getElementById('serviceFormPanel');
		const customSectionFormPanel = document.getElementById('customSectionFormPanel');
		const programStatusLabels = { active: ['status-active', 'متاح للتسجيل'], soon: ['status-soon', 'قريباً'], closed: ['status-closed', 'مغلق'] };
		const metricNumberFormatter = new Intl.NumberFormat('en-US');
		const metricAnimationFrames = new WeakMap();
		let siteContent;

		function animateMetricCount(element, targetValue, fromZero = false) {
			const previousFrame = metricAnimationFrames.get(element);
			if (previousFrame) {
				cancelAnimationFrame(previousFrame);
				metricAnimationFrames.delete(element);
			}

			const currentValue = Number(element.textContent.replace(/,/g, '')) || 0;
			const startValue = fromZero ? 0 : currentValue;
			if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
				element.textContent = metricNumberFormatter.format(targetValue);
				return;
			}

			const startTime = performance.now();
			const duration = 1800;
			element.textContent = metricNumberFormatter.format(startValue);
			const update = (currentTime) => {
				const progress = Math.min((currentTime - startTime) / duration, 1);
				const easedProgress = 1 - Math.pow(1 - progress, 4);
				element.textContent = metricNumberFormatter.format(Math.round(startValue + (targetValue - startValue) * easedProgress));
				if (progress < 1) {
					metricAnimationFrames.set(element, requestAnimationFrame(update));
				} else {
					element.textContent = metricNumberFormatter.format(targetValue);
					metricAnimationFrames.delete(element);
				}
			};
			metricAnimationFrames.set(element, requestAnimationFrame(update));
		}

		function showToast(message) {
			document.getElementById('toastMessage').textContent = message;
			bootstrap.Toast.getOrCreateInstance(document.getElementById('dashboardToast')).show();
		}

		function reportError(error) {
			console.error('تعذر حفظ محتوى الموقع:', error);
			showToast(error.message || 'تعذر حفظ التغييرات.');
		}

		function cloneContent(content) {
			return JSON.parse(JSON.stringify(content));
		}

		function createId(prefix) {
			return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
		}

		function commitContent(nextContent, message) {
			try {
				MadarSiteContent.save(nextContent);
				siteContent = nextContent;
				renderLists();
				showToast(message);
				return true;
			} catch (error) {
				reportError(error);
				return false;
			}
		}

		function updateProgramCount() {
			const targetValue = siteContent.programs.length;
			programCount.dataset.countTarget = String(targetValue);
			animateMetricCount(programCount, targetValue);
		}

		function filterPrograms() {
			const query = searchInput.value.trim().toLocaleLowerCase('ar');
			let visibleCount = 0;
			Array.from(programTableBody.rows).forEach((row) => {
				const matches = row.textContent.toLocaleLowerCase('ar').includes(query);
				row.hidden = !matches;
				if (matches) visibleCount += 1;
			});
			document.getElementById('emptySearch').hidden = visibleCount > 0;
		}

		function createActionButton(action, label, iconClass, isDelete = false) {
			const button = document.createElement('button');
			const icon = document.createElement('i');
			button.type = 'button';
			button.className = `action-btn${isDelete ? ' delete' : ''}`;
			button.dataset.action = action;
			button.setAttribute('aria-label', label);
			icon.className = `fa-solid ${iconClass}`;
			button.append(icon);
			return button;
		}

		function createProgramRow(program) {
			const row = document.createElement('tr');
			row.dataset.id = program.id;
			const programCell = document.createElement('td');
			const name = document.createElement('span');
			const details = document.createElement('span');
			name.className = 'program-name';
			name.textContent = program.name;
			details.className = 'program-sub';
			details.textContent = `${program.category} · ${program.description}`;
			programCell.append(name, details);

			const audienceCell = document.createElement('td');
			audienceCell.textContent = program.audience;
			const dateCell = document.createElement('td');
			dateCell.textContent = program.date;
			const [statusClass, statusText] = programStatusLabels[program.status];
			const statusCell = document.createElement('td');
			const status = document.createElement('span');
			status.className = `status ${statusClass}`;
			status.dataset.status = program.status;
			status.textContent = statusText;
			statusCell.append(status);

			const actionsCell = document.createElement('td');
			const actions = document.createElement('div');
			actions.className = 'row-actions';
			actions.append(
				createActionButton('edit-program', `تعديل ${program.name}`, 'fa-pen'),
				createActionButton('delete-program', `حذف ${program.name}`, 'fa-trash-can', true)
			);
			actionsCell.append(actions);
			row.append(programCell, audienceCell, dateCell, statusCell, actionsCell);
			return row;
		}

		function renderPrograms() {
			programTableBody.replaceChildren(...siteContent.programs.map(createProgramRow));
			filterPrograms();
			updateProgramCount();
		}

		function renderServices() {
			const list = document.getElementById('serviceList');
			list.replaceChildren();

			siteContent.services.forEach((service) => {
				const article = document.createElement('article');
				const iconBox = document.createElement('span');
				const icon = document.createElement('i');
				const copy = document.createElement('div');
				const title = document.createElement('strong');
				const description = document.createElement('small');
				const actions = document.createElement('div');
				article.className = 'service-row';
				article.dataset.id = service.id;
				iconBox.className = 'service-icon';
				icon.className = `fa-solid ${service.icon}`;
				iconBox.append(icon);
				copy.className = 'service-row-content';
				title.textContent = service.title;
				description.textContent = service.description;
				copy.append(title, description);
				actions.className = 'row-actions';
				actions.append(
					createActionButton('edit-service', `تعديل ${service.title}`, 'fa-pen'),
					createActionButton('delete-service', `حذف ${service.title}`, 'fa-trash-can', true)
				);
				article.append(iconBox, copy, actions);
				list.append(article);
			});

			if (!siteContent.services.length) {
				list.append(createEmptyMessage('لا توجد خدمات حالياً.'));
			}
		}

		function renderCustomSections() {
			const list = document.getElementById('customSectionList');
			list.replaceChildren();

			siteContent.customSections.forEach((section) => {
				const row = document.createElement('article');
				const copy = document.createElement('div');
				const title = document.createElement('strong');
				const description = document.createElement('p');
				const actions = document.createElement('div');
				const visibility = document.createElement('label');
				const checkbox = document.createElement('input');
				const visibilityText = document.createElement('span');
				row.className = 'content-row';
				row.dataset.id = section.id;
				copy.className = 'content-row-copy';
				title.textContent = section.title;
				description.textContent = section.description;
				copy.append(title, description);
				actions.className = 'row-actions';
				actions.append(
					createActionButton('edit-section', `تعديل ${section.title}`, 'fa-pen'),
					createActionButton('delete-section', `حذف ${section.title}`, 'fa-trash-can', true)
				);
				visibility.className = 'form-check form-switch m-0';
				checkbox.className = 'form-check-input';
				checkbox.type = 'checkbox';
				checkbox.checked = section.visible;
				checkbox.dataset.action = 'toggle-section';
				checkbox.setAttribute('aria-label', `إظهار ${section.title}`);
				visibilityText.className = 'form-check-label small';
				visibilityText.textContent = section.visible ? 'ظاهر' : 'مخفي';
				visibility.append(checkbox, visibilityText);
				row.append(copy, visibility, actions);
				list.append(row);
			});

			if (!siteContent.customSections.length) {
				list.append(createEmptyMessage('لم تتم إضافة أقسام مخصصة بعد.'));
			}
		}

		function createEmptyMessage(text) {
			const message = document.createElement('div');
			message.className = 'empty-list';
			message.textContent = text;
			return message;
		}

		function renderLists() {
			renderPrograms();
			renderServices();
			renderCustomSections();
		}

		function populateHomeForm() {
			document.getElementById('heroTitle').value = siteContent.hero.title;
			document.getElementById('heroHighlight').value = siteContent.hero.highlight;
			document.getElementById('heroDescription').value = siteContent.hero.description;
			document.getElementById('aboutDescription').value = siteContent.aboutDescription;
			document.getElementById('primaryButtonText').value = siteContent.hero.primaryButtonText;
			document.getElementById('primaryButtonHref').value = siteContent.hero.primaryButtonHref;
			document.getElementById('secondaryButtonText').value = siteContent.hero.secondaryButtonText;
			document.getElementById('secondaryButtonHref').value = siteContent.hero.secondaryButtonHref;
		}

		function populateSettingsForm() {
			document.getElementById('siteEmail').value = siteContent.settings.email;
			document.getElementById('sitePhone').value = siteContent.settings.phone;
			document.getElementById('siteAddress').value = siteContent.settings.address;
			document.getElementById('acceptApplications').checked = siteContent.settings.acceptApplications;
			document.getElementById('showUpcoming').checked = siteContent.settings.showUpcoming;
		}

		function populateDashboard() {
			populateHomeForm();
			populateSettingsForm();
			renderLists();
		}

		function resetProgramForm() {
			programForm.reset();
			document.getElementById('editingRow').value = '';
			document.getElementById('programFormTitle').textContent = 'إضافة برنامج تدريبي';
		}

		function validateHrefField(field, required) {
			const value = field.value.trim();
			const valid = (!required && !value) || MadarSiteContent.isSafeHref(value);
			field.setCustomValidity(valid ? '' : 'استخدم رابطاً آمناً مثل #contact أو https://example.com.');
			if (!valid) field.reportValidity();
			return valid;
		}

		try {
			siteContent = MadarSiteContent.load();
		} catch (error) {
			siteContent = MadarSiteContent.createDefaults();
			reportError(error);
		}
		populateDashboard();

		document.querySelectorAll('.metric-value[data-count-target]').forEach((element) => {
			animateMetricCount(element, Number(element.dataset.countTarget), true);
		});

		document.getElementById('homeContentForm').addEventListener('submit', (event) => {
			event.preventDefault();
			const primaryHref = document.getElementById('primaryButtonHref');
			const secondaryHref = document.getElementById('secondaryButtonHref');
			if (!validateHrefField(primaryHref, true) || !validateHrefField(secondaryHref, true)) return;

			const nextContent = cloneContent(siteContent);
			nextContent.hero = {
				title: document.getElementById('heroTitle').value.trim(),
				highlight: document.getElementById('heroHighlight').value.trim(),
				description: document.getElementById('heroDescription').value.trim(),
				primaryButtonText: document.getElementById('primaryButtonText').value.trim(),
				primaryButtonHref: primaryHref.value.trim(),
				secondaryButtonText: document.getElementById('secondaryButtonText').value.trim(),
				secondaryButtonHref: secondaryHref.value.trim()
			};
			nextContent.aboutDescription = document.getElementById('aboutDescription').value.trim();
			commitContent(nextContent, 'تم حفظ محتوى الصفحة الرئيسية.');
		});

		searchInput.addEventListener('input', filterPrograms);

		programForm.addEventListener('submit', (event) => {
			event.preventDefault();
			const editingId = document.getElementById('editingRow').value;
			const nextContent = cloneContent(siteContent);
			const program = {
				id: editingId || createId('program'),
				name: document.getElementById('programName').value.trim(),
				category: document.getElementById('programCategory').value.trim(),
				audience: document.getElementById('programAudience').value.trim(),
				date: document.getElementById('programDate').value,
				status: document.getElementById('programStatus').value,
				description: document.getElementById('programDescription').value.trim()
			};

			if (editingId) {
				nextContent.programs = nextContent.programs.map((item) => item.id === editingId ? program : item);
			} else {
				nextContent.programs.push(program);
			}
			if (commitContent(nextContent, editingId ? 'تم تحديث البرنامج بنجاح.' : 'تمت إضافة البرنامج بنجاح.')) {
				resetProgramForm();
				bootstrap.Collapse.getOrCreateInstance(programFormPanel).hide();
			}
		});

		document.getElementById('cancelProgramEdit').addEventListener('click', resetProgramForm);
		document.getElementById('programTable').addEventListener('click', (event) => {
			const button = event.target.closest('button[data-action]');
			if (!button) return;
			const row = button.closest('tr');
			const program = siteContent.programs.find((item) => item.id === row.dataset.id);
			if (!program) return;

			if (button.dataset.action === 'delete-program') {
				if (window.confirm('هل تريد حذف هذا البرنامج؟')) {
					const nextContent = cloneContent(siteContent);
					nextContent.programs = nextContent.programs.filter((item) => item.id !== program.id);
					commitContent(nextContent, 'تم حذف البرنامج.');
				}
				return;
			}

			document.getElementById('editingRow').value = program.id;
			document.getElementById('programName').value = program.name;
			document.getElementById('programCategory').value = program.category;
			document.getElementById('programAudience').value = program.audience;
			document.getElementById('programDate').value = program.date;
			document.getElementById('programStatus').value = program.status;
			document.getElementById('programDescription').value = program.description;
			document.getElementById('programFormTitle').textContent = 'تعديل البرنامج التدريبي';
			bootstrap.Collapse.getOrCreateInstance(programFormPanel).show();
			document.getElementById('programName').focus();
		});

		function clearServiceFormState() {
			document.getElementById('editingServiceId').value = '';
			document.getElementById('serviceFormTitle').textContent = 'إضافة خدمة';
		}

		function resetServiceForm() {
			document.getElementById('serviceForm').reset();
			clearServiceFormState();
		}

		document.getElementById('newServiceButton').addEventListener('click', () => {
			resetServiceForm();
			bootstrap.Collapse.getOrCreateInstance(serviceFormPanel).show();
			document.getElementById('serviceTitle').focus();
		});
		document.getElementById('closeServiceForm').addEventListener('click', () => {
			bootstrap.Collapse.getOrCreateInstance(serviceFormPanel).hide();
		});
		document.getElementById('serviceForm').addEventListener('reset', () => {
			window.setTimeout(clearServiceFormState, 0);
		});
		document.getElementById('serviceForm').addEventListener('submit', (event) => {
			event.preventDefault();
			const editingId = document.getElementById('editingServiceId').value;
			const nextContent = cloneContent(siteContent);
			const service = {
				id: editingId || createId('service'),
				title: document.getElementById('serviceTitle').value.trim(),
				description: document.getElementById('serviceDescription').value.trim(),
				icon: document.getElementById('serviceIcon').value
			};
			if (editingId) {
				nextContent.services = nextContent.services.map((item) => item.id === editingId ? service : item);
			} else {
				nextContent.services.push(service);
			}
			if (commitContent(nextContent, editingId ? 'تم تحديث الخدمة.' : 'تمت إضافة الخدمة.')) {
				resetServiceForm();
				bootstrap.Collapse.getOrCreateInstance(serviceFormPanel).hide();
			}
		});
		document.getElementById('serviceList').addEventListener('click', (event) => {
			const button = event.target.closest('button[data-action]');
			if (!button) return;
			const row = button.closest('.service-row');
			const service = siteContent.services.find((item) => item.id === row.dataset.id);
			if (!service) return;

			if (button.dataset.action === 'delete-service') {
				if (window.confirm('هل تريد حذف هذه الخدمة؟')) {
					const nextContent = cloneContent(siteContent);
					nextContent.services = nextContent.services.filter((item) => item.id !== service.id);
					commitContent(nextContent, 'تم حذف الخدمة.');
				}
				return;
			}

			document.getElementById('editingServiceId').value = service.id;
			document.getElementById('serviceTitle').value = service.title;
			document.getElementById('serviceDescription').value = service.description;
			document.getElementById('serviceIcon').value = service.icon;
			document.getElementById('serviceFormTitle').textContent = 'تعديل الخدمة';
			bootstrap.Collapse.getOrCreateInstance(serviceFormPanel).show();
			document.getElementById('serviceTitle').focus();
		});

		function clearCustomSectionFormState() {
			document.getElementById('editingCustomSectionId').value = '';
			document.getElementById('customSectionFormTitle').textContent = 'إضافة قسم';
		}

		function resetCustomSectionForm() {
			document.getElementById('customSectionForm').reset();
			clearCustomSectionFormState();
		}

		document.getElementById('newSectionButton').addEventListener('click', () => {
			resetCustomSectionForm();
			bootstrap.Collapse.getOrCreateInstance(customSectionFormPanel).show();
			document.getElementById('customSectionTitle').focus();
		});
		document.getElementById('closeCustomSectionForm').addEventListener('click', () => {
			bootstrap.Collapse.getOrCreateInstance(customSectionFormPanel).hide();
		});
		document.getElementById('customSectionForm').addEventListener('reset', () => {
			window.setTimeout(clearCustomSectionFormState, 0);
		});
		document.getElementById('customSectionForm').addEventListener('submit', (event) => {
			event.preventDefault();
			const buttonText = document.getElementById('customSectionButtonText').value.trim();
			const buttonHref = document.getElementById('customSectionButtonHref');
			if (Boolean(buttonText) !== Boolean(buttonHref.value.trim())) {
				showToast('أدخل نص الزر والرابط معاً، أو اترك الحقلين فارغين.');
				return;
			}
			if (!validateHrefField(buttonHref, false)) return;

			const editingId = document.getElementById('editingCustomSectionId').value;
			const nextContent = cloneContent(siteContent);
			const section = {
				id: editingId || createId('section'),
				title: document.getElementById('customSectionTitle').value.trim(),
				description: document.getElementById('customSectionDescription').value.trim(),
				buttonText,
				buttonHref: buttonHref.value.trim(),
				visible: document.getElementById('customSectionVisible').checked
			};
			if (editingId) {
				nextContent.customSections = nextContent.customSections.map((item) => item.id === editingId ? section : item);
			} else {
				nextContent.customSections.push(section);
			}
			if (commitContent(nextContent, editingId ? 'تم تحديث القسم.' : 'تمت إضافة القسم.')) {
				resetCustomSectionForm();
				bootstrap.Collapse.getOrCreateInstance(customSectionFormPanel).hide();
			}
		});
		document.getElementById('customSectionList').addEventListener('click', (event) => {
			const button = event.target.closest('button[data-action]');
			if (!button) return;
			const row = button.closest('.content-row');
			const section = siteContent.customSections.find((item) => item.id === row.dataset.id);
			if (!section) return;

			if (button.dataset.action === 'delete-section') {
				if (window.confirm('هل تريد حذف هذا القسم؟')) {
					const nextContent = cloneContent(siteContent);
					nextContent.customSections = nextContent.customSections.filter((item) => item.id !== section.id);
					commitContent(nextContent, 'تم حذف القسم.');
				}
				return;
			}

			document.getElementById('editingCustomSectionId').value = section.id;
			document.getElementById('customSectionTitle').value = section.title;
			document.getElementById('customSectionDescription').value = section.description;
			document.getElementById('customSectionButtonText').value = section.buttonText;
			document.getElementById('customSectionButtonHref').value = section.buttonHref;
			document.getElementById('customSectionVisible').checked = section.visible;
			document.getElementById('customSectionFormTitle').textContent = 'تعديل القسم';
			bootstrap.Collapse.getOrCreateInstance(customSectionFormPanel).show();
			document.getElementById('customSectionTitle').focus();
		});
		document.getElementById('customSectionList').addEventListener('change', (event) => {
			const checkbox = event.target.closest('input[data-action="toggle-section"]');
			if (!checkbox) return;
			const row = checkbox.closest('.content-row');
			const nextContent = cloneContent(siteContent);
			const section = nextContent.customSections.find((item) => item.id === row.dataset.id);
			if (!section) return;
			section.visible = checkbox.checked;
			commitContent(nextContent, section.visible ? 'تم إظهار القسم.' : 'تم إخفاء القسم.');
		});

		document.getElementById('settingsForm').addEventListener('submit', (event) => {
			event.preventDefault();
			const nextContent = cloneContent(siteContent);
			nextContent.settings = {
				email: document.getElementById('siteEmail').value.trim(),
				phone: document.getElementById('sitePhone').value.trim(),
				address: document.getElementById('siteAddress').value.trim(),
				acceptApplications: document.getElementById('acceptApplications').checked,
				showUpcoming: document.getElementById('showUpcoming').checked
			};
			commitContent(nextContent, 'تم حفظ إعدادات الموقع.');
		});

		document.getElementById('resetSiteContent').addEventListener('click', () => {
			if (!window.confirm('سيتم حذف جميع التعديلات وإرجاع محتوى الموقع إلى الإعدادات الافتراضية. هل تريد المتابعة؟')) return;
			try {
				siteContent = MadarSiteContent.reset();
				populateDashboard();
				showToast('تمت إعادة محتوى الموقع إلى الإعدادات الافتراضية.');
			} catch (error) {
				reportError(error);
			}
		});

		window.addEventListener('storage', (event) => {
			if (event.key !== MadarSiteContent.key && event.key !== null) return;
			try {
				siteContent = MadarSiteContent.load();
				populateDashboard();
				showToast('تم تحديث محتوى الموقع من تبويب آخر.');
			} catch (error) {
				reportError(error);
			}
		});

		document.querySelectorAll('.side-link[href^="#"]').forEach((link) => {
			link.addEventListener('click', () => {
				document.querySelectorAll('.side-link').forEach((item) => item.classList.remove('active'));
				document.querySelectorAll(`.side-link[href="${link.getAttribute('href')}"]`).forEach((item) => item.classList.add('active'));
			});
		});

		const mobileSidebar = document.getElementById('mobileSidebar');
		mobileSidebar.querySelectorAll('.side-link[href^="#"]').forEach((link) => {
			link.addEventListener('click', (event) => {
				event.preventDefault();
				const sectionHash = link.getAttribute('href');
				const closeMenuAndNavigate = () => {
					mobileSidebar.addEventListener('hidden.bs.offcanvas', () => {
						window.location.hash = sectionHash;
					}, { once: true });
					bootstrap.Offcanvas.getOrCreateInstance(mobileSidebar).hide();
				};

				if (mobileSidebar.classList.contains('showing')) {
					mobileSidebar.addEventListener('shown.bs.offcanvas', closeMenuAndNavigate, { once: true });
				} else {
					closeMenuAndNavigate();
				}
			});
		});

		document.getElementById('currentYear').textContent = String(new Date().getFullYear());