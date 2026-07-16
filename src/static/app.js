document.addEventListener("DOMContentLoaded", () => {
  const capabilitiesList = document.getElementById("capabilities-list");
  const capabilitySelect = document.getElementById("capability");
  const registerForm = document.getElementById("register-form");
  const messageDiv = document.getElementById("message");
  const searchInput = document.getElementById("search-input");
  const practiceFilter = document.getElementById("practice-filter");
  const industryFilter = document.getElementById("industry-filter");
  const skillFilter = document.getElementById("skill-filter");
  const availabilityFilter = document.getElementById("availability-filter");
  const certificationFilter = document.getElementById("certification-filter");
  const sortSelect = document.getElementById("sort-select");
  const clearFiltersButton = document.getElementById("clear-filters-btn");

  const filters = {
    search: "",
    practice: "",
    industry: "",
    skill: "",
    availability: "",
    certification: "",
    sort: "name",
  };

  let capabilitiesData = {};

  function normalizeValue(value) {
    return (value || "").toString().trim().toLowerCase();
  }

  function escapeHtml(value) {
    return (value || "")
      .toString()
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function setSelectOptions(selectElement, values, placeholderLabel) {
    const selectedValue = selectElement.value;
    selectElement.innerHTML = "";

    const placeholderOption = document.createElement("option");
    placeholderOption.value = "";
    placeholderOption.textContent = placeholderLabel;
    selectElement.appendChild(placeholderOption);

    values.forEach((value) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      selectElement.appendChild(option);
    });

    if (["", ...values].includes(selectedValue)) {
      selectElement.value = selectedValue;
    }
  }

  function populateFilterOptions() {
    const entries = Object.entries(capabilitiesData);

    const practiceAreas = [...new Set(entries.map(([, details]) => details.practice_area).filter(Boolean))].sort(
      (a, b) => a.localeCompare(b)
    );
    const industries = [
      ...new Set(entries.flatMap(([, details]) => details.industry_verticals || []).filter(Boolean)),
    ].sort((a, b) => a.localeCompare(b));
    const skillLevels = [
      ...new Set(entries.flatMap(([, details]) => details.skill_levels || []).filter(Boolean)),
    ].sort((a, b) => a.localeCompare(b));

    setSelectOptions(practiceFilter, practiceAreas, "All practice areas");
    setSelectOptions(industryFilter, industries, "All industries");
    setSelectOptions(skillFilter, skillLevels, "All skill levels");
  }

  function populateRegistrationOptions() {
    const selectedValue = capabilitySelect.value;
    capabilitySelect.innerHTML = "<option value=\"\">-- Select a capability --</option>";

    Object.keys(capabilitiesData)
      .sort((a, b) => a.localeCompare(b))
      .forEach((name) => {
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        capabilitySelect.appendChild(option);
      });

    if (Object.keys(capabilitiesData).includes(selectedValue)) {
      capabilitySelect.value = selectedValue;
    }
  }

  function capabilityMatchesFilters(name, details) {
    const searchHaystack = normalizeValue([
      name,
      details.description,
      details.practice_area,
      ...(details.certifications || []),
      ...(details.consultants || []),
    ].join(" "));

    const certificationText = normalizeValue((details.certifications || []).join(" "));
    const practiceArea = details.practice_area || "";
    const industries = details.industry_verticals || [];
    const skillLevels = details.skill_levels || [];
    const capacity = details.capacity || 0;

    const matchesSearch =
      !filters.search || searchHaystack.includes(normalizeValue(filters.search));
    const matchesPractice =
      !filters.practice || practiceArea === filters.practice;
    const matchesIndustry =
      !filters.industry || industries.includes(filters.industry);
    const matchesSkill =
      !filters.skill || skillLevels.includes(filters.skill);
    const matchesAvailability =
      filters.availability !== "available" || capacity > 0;
    const matchesCertification =
      !filters.certification ||
      certificationText.includes(normalizeValue(filters.certification));

    return (
      matchesSearch &&
      matchesPractice &&
      matchesIndustry &&
      matchesSkill &&
      matchesAvailability &&
      matchesCertification
    );
  }

  function sortCapabilityEntries(entries) {
    const sorted = [...entries];

    sorted.sort(([nameA, detailsA], [nameB, detailsB]) => {
      if (filters.sort === "capacity") {
        return (detailsB.capacity || 0) - (detailsA.capacity || 0) || nameA.localeCompare(nameB);
      }

      if (filters.sort === "consultants") {
        return (
          (detailsB.consultants?.length || 0) - (detailsA.consultants?.length || 0) ||
          nameA.localeCompare(nameB)
        );
      }

      if (filters.sort === "practice") {
        return (
          (detailsA.practice_area || "").localeCompare(detailsB.practice_area || "") ||
          nameA.localeCompare(nameB)
        );
      }

      return nameA.localeCompare(nameB);
    });

    return sorted;
  }

  function renderCapabilities() {
    const entries = Object.entries(capabilitiesData).filter(([name, details]) =>
      capabilityMatchesFilters(name, details)
    );
    const sortedEntries = sortCapabilityEntries(entries);

    capabilitiesList.innerHTML = "";

    if (sortedEntries.length === 0) {
      capabilitiesList.innerHTML =
        "<p class=\"empty-state\">No capabilities match your current filters.</p>";
      return;
    }

    sortedEntries.forEach(([name, details]) => {
      const capabilityCard = document.createElement("div");
      capabilityCard.className = "capability-card";

      const availableCapacity = details.capacity || 0;
      const currentConsultants = details.consultants ? details.consultants.length : 0;

      const consultantsHTML =
        details.consultants && details.consultants.length > 0
          ? `<div class="consultants-section">
              <h5>Registered Consultants:</h5>
              <ul class="consultants-list">
                ${details.consultants
                  .map(
                    (email) =>
                      `<li><span class="consultant-email">${escapeHtml(
                        email
                      )}</span><button class="delete-btn" data-capability="${escapeHtml(
                        name
                      )}" data-email="${escapeHtml(email)}">❌</button></li>`
                  )
                  .join("")}
              </ul>
            </div>`
          : `<p><em>No consultants registered yet</em></p>`;

      capabilityCard.innerHTML = `
          <h4>${escapeHtml(name)}</h4>
          <p>${escapeHtml(details.description)}</p>
          <p><strong>Practice Area:</strong> ${escapeHtml(details.practice_area)}</p>
          <p><strong>Industry Verticals:</strong> ${
            details.industry_verticals && details.industry_verticals.length > 0
              ? escapeHtml(details.industry_verticals.join(", "))
              : "Not specified"
          }</p>
          <p><strong>Capacity:</strong> ${availableCapacity} hours/week available</p>
          <p><strong>Current Team:</strong> ${currentConsultants} consultants</p>
          <div class="consultants-container">
            ${consultantsHTML}
          </div>
        `;

      capabilitiesList.appendChild(capabilityCard);
    });

    document.querySelectorAll(".delete-btn").forEach((button) => {
      button.addEventListener("click", handleUnregister);
    });
  }

  function updateFiltersFromControls() {
    filters.search = searchInput.value;
    filters.practice = practiceFilter.value;
    filters.industry = industryFilter.value;
    filters.skill = skillFilter.value;
    filters.availability = availabilityFilter.value;
    filters.certification = certificationFilter.value;
    filters.sort = sortSelect.value;
  }

  function resetFilters() {
    searchInput.value = "";
    practiceFilter.value = "";
    industryFilter.value = "";
    skillFilter.value = "";
    availabilityFilter.value = "";
    certificationFilter.value = "";
    sortSelect.value = "name";
    updateFiltersFromControls();
    renderCapabilities();
  }

  // Function to fetch capabilities from API
  async function fetchCapabilities() {
    try {
      const response = await fetch("/capabilities");
      capabilitiesData = await response.json();
      populateFilterOptions();
      populateRegistrationOptions();
      renderCapabilities();
    } catch (error) {
      capabilitiesList.innerHTML =
        "<p>Failed to load capabilities. Please try again later.</p>";
      console.error("Error fetching capabilities:", error);
    }
  }

  // Handle unregister functionality
  async function handleUnregister(event) {
    const button = event.currentTarget;
    const capability = button.getAttribute("data-capability");
    const email = button.getAttribute("data-email");

    try {
      const response = await fetch(
        `/capabilities/${encodeURIComponent(
          capability
        )}/unregister?email=${encodeURIComponent(email)}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";

        // Refresh capabilities list to show updated consultants
        fetchCapabilities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to unregister. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error unregistering:", error);
    }
  }

  // Handle form submission
  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const capability = document.getElementById("capability").value;

    try {
      const response = await fetch(
        `/capabilities/${encodeURIComponent(
          capability
        )}/register?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        registerForm.reset();

        // Refresh capabilities list to show updated consultants
        fetchCapabilities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to register. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error registering:", error);
    }
  });

  [
    searchInput,
    practiceFilter,
    industryFilter,
    skillFilter,
    availabilityFilter,
    certificationFilter,
    sortSelect,
  ].forEach((control) => {
    const eventName = control.tagName === "INPUT" ? "input" : "change";
    control.addEventListener(eventName, () => {
      updateFiltersFromControls();
      renderCapabilities();
    });
  });

  clearFiltersButton.addEventListener("click", resetFilters);

  // Initialize app
  fetchCapabilities();
});
