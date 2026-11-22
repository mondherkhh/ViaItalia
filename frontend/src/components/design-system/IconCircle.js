import styled from "styled-components";

const colors = {
  blue: "var(--adm-info)",
  red: "var(--adm-danger)",
  orange: "var(--adm-warning)",
  purple: "var(--adm-purple)",
  green: "var(--adm-accent)",
};

const pick = (c) => colors[c || "green"] || colors.green;

export const IconCircle = styled.div`
  width: 3.2rem;
  height: 3.2rem;
  border-radius: 50%;
  background: color-mix(in srgb, ${({ $color }) => pick($color)} 14%, transparent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: ${({ $color }) => pick($color)};
  border: 1px solid color-mix(in srgb, ${({ $color }) => pick($color)} 24%, transparent);
`;
